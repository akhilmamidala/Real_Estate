import express from "express";
import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import dotenv from "dotenv";
import validator from "validator";
import crypto from "crypto";
import userModel from "../models/userModel.js";
import { Admin } from "../models/userModel.js";
import emailService from "../services/emailService.js";
import { validateEmail, isDisposableEmail } from "../utils/emailValidation.js";

const backendurl = process.env.BACKEND_URL;

// ── User session: short-lived access token + rotating httpOnly refresh token ──
const USER_REFRESH_COOKIE = 'user_refresh';

const userRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/',
});

// rememberMe → 30d refresh token; else → 7d
const issueUserSession = async (res, user, rememberMe = false) => {
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 7 * 24 * 60 * 60 * 1000;
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const userRefreshTokenHash = crypto.createHash('sha256').update(refreshToken).digest('hex');
  const userRefreshTokenExpiry = new Date(Date.now() + ttlMs);
  await userModel.updateById(user._id, { userRefreshTokenHash, userRefreshTokenExpiry });

  res.cookie(USER_REFRESH_COOKIE, refreshToken, {
    ...userRefreshCookieOptions(),
    maxAge: ttlMs,
  });

  // Short-lived access token — refresh token handles persistence
  return jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
};

dotenv.config();

// Generic message so attackers can't tell which of email/password was wrong
const GENERIC_LOGIN_ERROR = "Invalid email or password";
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MS = 15 * 60 * 1000;

const isAccountLocked = (account) => account.lockUntil && new Date(account.lockUntil).getTime() > Date.now();

const lockedResponse = (res, account) => {
  const minutes = Math.ceil((new Date(account.lockUntil).getTime() - Date.now()) / 60000);
  return res.status(423).json({
    message: `Too many failed attempts. Account locked — try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`,
    success: false,
  });
};

const registerFailedAttempt = async (Model, account) => {
  const failedLoginAttempts = (account.failedLoginAttempts || 0) + 1;
  const updates = { failedLoginAttempts };
  if (failedLoginAttempts >= MAX_FAILED_ATTEMPTS) {
    updates.lockUntil = new Date(Date.now() + LOCK_DURATION_MS);
    updates.failedLoginAttempts = 0;
  }
  await Model.updateById(account._id, updates);
};

const clearFailedAttempts = async (Model, account) => {
  if (account.failedLoginAttempts || account.lockUntil) {
    await Model.updateById(account._id, { failedLoginAttempts: 0, lockUntil: null });
  }
};

const login = async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body;
    const Registeruser = await userModel.findOne({ email });
    if (!Registeruser) {
      return res.status(401).json({ message: GENERIC_LOGIN_ERROR, success: false });
    }

    if (isAccountLocked(Registeruser)) {
      return lockedResponse(res, Registeruser);
    }

    // Verify password before revealing anything about account state
    // (verification status leaks account existence otherwise)
    const isMatch = await bcrypt.compare(password, Registeruser.password);
    if (!isMatch) {
      await registerFailedAttempt(userModel, Registeruser);
      return res.status(401).json({ message: GENERIC_LOGIN_ERROR, success: false });
    }

    await clearFailedAttempts(userModel, Registeruser);

    // Handle legacy users (registered before email verification was implemented)
    // They don't have isEmailVerified set and don't have a verification token
    const isLegacyUser = Registeruser.isEmailVerified === undefined &&
                         !Registeruser.emailVerificationToken;

    if (isLegacyUser) {
      // Auto-verify legacy users - they already confirmed their email when registering
      Registeruser.isEmailVerified = true;
      await userModel.updateById(Registeruser._id, { isEmailVerified: true });
      console.log(`[Auth] Auto-verified legacy user: ${email}`);
    }

    // Check if email is verified (only for new users who haven't verified)
    if (!Registeruser.isEmailVerified && !isLegacyUser) {
      // Check if they have a verification token (means we've sent them an email)
      if (Registeruser.emailVerificationToken) {
        return res.status(403).json({
          message: "Please verify your email before logging in. Check your inbox for the verification link.",
          success: false,
          requiresVerification: true
        });
      } else {
        // Edge case: isEmailVerified is false but no token (shouldn't happen, but handle it)
        // Generate a new verification token and send email
        const verificationToken = crypto.randomBytes(32).toString("hex");
        const hashedVerificationToken = crypto.createHash("sha256").update(verificationToken).digest("hex");

        Registeruser.emailVerificationToken = hashedVerificationToken;
        Registeruser.verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
        await userModel.updateById(Registeruser._id, {
          emailVerificationToken: hashedVerificationToken,
          verificationTokenExpiry: Registeruser.verificationTokenExpiry,
        });

        try {
          const verificationUrl = `${process.env.WEBSITE_URL}/verify-email/${verificationToken}`;
          await emailService.sendEmailVerification(email, Registeruser.name, verificationUrl);
        } catch (emailError) {
          console.error('Failed to send verification email:', emailError);
        }

        return res.status(403).json({
          message: "We've sent a verification email to your inbox. Please verify your email to continue.",
          success: false,
          requiresVerification: true,
          emailSent: true
        });
      }
    }

    const token = await issueUserSession(res, Registeruser, rememberMe);
    return res.json({
      token,
      user: { name: Registeruser.name, email: Registeruser.email },
      success: true,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error", success: false });
  }
};

const register = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    // Validate email format
    if (!validator.isEmail(email)) {
      return res.json({ message: "Invalid email format", success: false });
    }

    // Validate against disposable/fake emails
    const emailValidation = validateEmail(email);
    if (!emailValidation.valid) {
      return res.json({ message: emailValidation.reason, success: false });
    }

    // Check for existing account before attempting insert
    const existing = await userModel.findOne({ email });
    if (existing) {
      return res.json({ message: "An account with this email already exists.", success: false });
    }

    // Hash password (cost 12 — ~250ms on modern hardware, well above brute-force threshold)
    const hashedPassword = await bcrypt.hash(password, 12);

    // Generate email verification token
    const verificationToken = crypto.randomBytes(32).toString("hex");
    const hashedVerificationToken = crypto.createHash("sha256").update(verificationToken).digest("hex");

    // Create new user (email NOT verified yet)
    await userModel.create({
      name,
      email,
      password: hashedPassword,
      isEmailVerified: false,
      emailVerificationToken: hashedVerificationToken,
      verificationTokenExpiry: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 hours
    });

    // Send verification email (not welcome email)
    try {
      const verificationUrl = `${process.env.WEBSITE_URL}/verify-email/${verificationToken}`;
      await emailService.sendEmailVerification(email, name, verificationUrl);
    } catch (emailError) {
      console.error('Failed to send verification email:', emailError);
      // Don't fail the registration if email fails, but log it
    }

    // DO NOT return token yet - user must verify email first
    return res.json({
      message: "Registration successful! Please check your email to verify your account.",
      success: true,
      requiresVerification: true
    });
  } catch (error) {
    // Handle race-condition duplicate inserts (two simultaneous requests)
    if (error.code === '23505') {
      return res.json({ message: "An account with this email already exists.", success: false });
    }
    console.error(error);
    return res.json({ message: "Server error", success: false });
  }
};

const forgotpassword = async (req, res) => {
  try {
    const { email } = req.body;
    const user = await userModel.findOne({ email });
    if (!user) {
      // Return 200 to prevent user enumeration
      return res.status(200).json({ message: "If an account with that email exists, a reset link has been sent.", success: true });
    }

    // Generate cryptographically secure token
    const resetToken = crypto.randomBytes(32).toString("hex");

    // Hash the token before storing in database
    const hashedToken = crypto.createHash("sha256").update(resetToken).digest("hex");

    user.resetToken = hashedToken;
    user.resetTokenExpire = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes
    await userModel.updateById(user._id, { resetToken: user.resetToken, resetTokenExpire: user.resetTokenExpire });

    // Send password reset email (non-fatal — token is already saved)
    const resetUrl = `${process.env.WEBSITE_URL}/reset/${resetToken}`;
    try {
      await emailService.sendPasswordResetEmail(email, resetUrl);
    } catch (emailError) {
      console.error('Failed to send password reset email:', emailError);
    }

    // Generic message regardless of whether email exists — prevents user enumeration
    return res.status(200).json({ message: "If an account with that email exists, a reset link has been sent.", success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};

const resetpassword = async (req, res) => {
  try {
    const { token } = req.params;
    const { password } = req.body;

    // Hash the received token to compare with database
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await userModel.findOne({
      resetToken: hashedToken,
      resetTokenExpire: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({ message: "Invalid or expired token", success: false });
    }

    await userModel.updateById(user._id, {
      password: await bcrypt.hash(password, 12), // Increased salt rounds
      resetToken: null,
      resetTokenExpire: null,
    });

    return res.status(200).json({ message: "Password reset successful", success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};

// ── Admin session: short-lived access token + rotating refresh token ─────────
// Access token: 2h JWT (response body, kept in admin localStorage as before).
// Refresh token: random 48-byte secret in an httpOnly cookie, SHA-256 hash
// stored on the Admin doc. Rotated on every refresh; cleared on logout.
const ADMIN_REFRESH_COOKIE = 'admin_refresh';
const REFRESH_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const sha256 = (value) => crypto.createHash('sha256').update(value).digest('hex');

// Cross-site cookie (Vercel admin → Render API) needs SameSite=None; Secure.
// Path-scoped so the cookie is only sent to admin auth endpoints.
const refreshCookieOptions = () => ({
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
  path: '/api/users/admin',
});

const issueAdminSession = async (res, admin, extraUpdates = {}) => {
  const refreshToken = crypto.randomBytes(48).toString('hex');
  const refreshTokenHash = sha256(refreshToken);
  const refreshTokenExpiry = new Date(Date.now() + REFRESH_TTL_MS);
  await Admin.updateById(admin._id, { ...extraUpdates, refreshTokenHash, refreshTokenExpiry });

  res.cookie(ADMIN_REFRESH_COOKIE, refreshToken, {
    ...refreshCookieOptions(),
    maxAge: REFRESH_TTL_MS,
  });

  return jwt.sign({ email: admin.email }, process.env.JWT_SECRET, { expiresIn: '2h' });
};

const adminlogin = async (req, res) => {
  try {
    const { email, password } = req.body;

    const admin = await Admin.findOne({ email });
    if (!admin) {
      return res.status(401).json({ message: "Invalid credentials", success: false });
    }

    if (isAccountLocked(admin)) {
      return lockedResponse(res, admin);
    }

    const isMatch = await bcrypt.compare(password, admin.password);
    if (!isMatch) {
      await registerFailedAttempt(Admin, admin);
      return res.status(401).json({ message: "Invalid credentials", success: false });
    }

    const token = await issueAdminSession(res, admin, {
      failedLoginAttempts: 0,
      lockUntil: null,
      lastLogin: new Date(),
    });
    return res.json({ token, success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};

const adminRefresh = async (req, res) => {
  try {
    const raw = req.cookies?.[ADMIN_REFRESH_COOKIE];
    if (!raw) {
      return res.status(401).json({ message: "Session expired. Please login again.", success: false });
    }

    const admin = await Admin.findOne({
      refreshTokenHash: sha256(raw),
      refreshTokenExpiry: { $gt: new Date() },
    });

    if (!admin) {
      res.clearCookie(ADMIN_REFRESH_COOKIE, refreshCookieOptions());
      return res.status(401).json({ message: "Session expired. Please login again.", success: false });
    }

    // Rotate: each refresh token is single-use
    const token = await issueAdminSession(res, admin);
    return res.json({ token, success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};

const adminLogout = async (req, res) => {
  try {
    const raw = req.cookies?.[ADMIN_REFRESH_COOKIE];
    if (raw) {
      await Admin.updateMany(
        { refreshTokenHash: sha256(raw) },
        { refreshTokenHash: null, refreshTokenExpiry: null }
      );
    }
    res.clearCookie(ADMIN_REFRESH_COOKIE, refreshCookieOptions());
    return res.json({ message: "Logged out", success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};

const userRefresh = async (req, res) => {
  try {
    const raw = req.cookies?.[USER_REFRESH_COOKIE];
    if (!raw) {
      return res.status(401).json({ message: 'Session expired. Please login again.', success: false });
    }

    const hash = crypto.createHash('sha256').update(raw).digest('hex');
    const user = await userModel.findOne({
      userRefreshTokenHash: hash,
      userRefreshTokenExpiry: { $gt: new Date() },
    });

    if (!user) {
      res.clearCookie(USER_REFRESH_COOKIE, userRefreshCookieOptions());
      return res.status(401).json({ message: 'Session expired. Please login again.', success: false });
    }

    // Rotate — single-use token
    const token = await issueUserSession(res, user);
    return res.json({ token, success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', success: false });
  }
};

const logout = async (req, res) => {
  try {
    const raw = req.cookies?.[USER_REFRESH_COOKIE];
    if (raw) {
      const hash = crypto.createHash('sha256').update(raw).digest('hex');
      await userModel.updateMany(
        { userRefreshTokenHash: hash },
        { userRefreshTokenHash: null, userRefreshTokenExpiry: null }
      );
    }
    res.clearCookie(USER_REFRESH_COOKIE, userRefreshCookieOptions());
    return res.json({ message: 'Logged out', success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', success: false });
  }
};

// Email verification endpoint
const verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    // Hash the received token to compare with database
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await userModel.findOne({
      emailVerificationToken: hashedToken,
      verificationTokenExpiry: { $gt: new Date() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Invalid or expired verification link. Please register again or contact support.",
        success: false
      });
    }

    // Mark email as verified
    user.isEmailVerified = true;
    await userModel.updateById(user._id, {
      isEmailVerified: true,
      emailVerificationToken: null,
      verificationTokenExpiry: null,
    });

    // Send welcome email now that email is verified
    try {
      await emailService.sendWelcomeEmail(user.email, user.name);
    } catch (emailError) {
      console.error('Failed to send welcome email:', emailError);
      // Don't fail verification if welcome email fails
    }

    // Auto-login after verification — issue a session with rememberMe=true (30d refresh cookie)
    const authToken = await issueUserSession(res, user, true);

    return res.status(200).json({
      message: "Email verified successfully! You can now log in.",
      success: true,
      token: authToken,
      user: { name: user.name, email: user.email }
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};

const getname = async (req, res) => {
  try {
    const user = await userModel.findById(req.user.id);
    if (user) delete user.password;
    return res.json(user);
  }
  catch (error) {
    console.error(error);
    return res.json({ message: "Server error", success: false });
  }
}

const updateProfile = async (req, res) => {
  try {
    const { name, currentPassword, newPassword } = req.body;
    const user = await userModel.findById(req.user.id);
    if (!user) return res.status(404).json({ message: "User not found", success: false });

    const updates = {};

    if (name !== undefined) {
      const trimmed = name.trim();
      if (!trimmed) return res.status(400).json({ message: "Name cannot be empty", success: false });
      updates.name = trimmed;
    }

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ message: "Current password is required to change your password", success: false });
      }
      const isMatch = await bcrypt.compare(currentPassword, user.password);
      if (!isMatch) {
        return res.status(400).json({ message: "Current password is incorrect", success: false });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({ message: "New password must be at least 8 characters", success: false });
      }
      updates.password = await bcrypt.hash(newPassword, 12);
    }

    const updated = await userModel.updateById(req.user.id, updates);
    return res.json({
      message: "Profile updated successfully",
      success: true,
      user: { name: updated.name, email: updated.email },
    });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: "Server error", success: false });
  }
};



const resendVerification = async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: 'Email is required', success: false });
    }

    const user = await userModel.findOne({ email: email.toLowerCase().trim() });

    // Generic response to prevent user enumeration
    if (!user || user.isEmailVerified) {
      return res.status(200).json({ message: 'If this account exists and is unverified, a new link has been sent.', success: true });
    }

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(verificationToken).digest('hex');

    user.emailVerificationToken = hashedToken;
    user.verificationTokenExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);
    await userModel.updateById(user._id, {
      emailVerificationToken: hashedToken,
      verificationTokenExpiry: user.verificationTokenExpiry,
    });

    try {
      const verificationUrl = `${process.env.WEBSITE_URL}/verify-email/${verificationToken}`;
      await emailService.sendEmailVerification(email, user.name, verificationUrl);
    } catch (emailError) {
      console.error('Failed to resend verification email:', emailError);
    }

    return res.status(200).json({ message: 'If this account exists and is unverified, a new link has been sent.', success: true });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Server error', success: false });
  }
};

export { login, register, forgotpassword, resetpassword, adminlogin, adminRefresh, adminLogout, logout, userRefresh, getname, verifyEmail, updateProfile, resendVerification };