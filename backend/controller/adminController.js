import Stats from "../models/statsModel.js";
import Property from "../models/propertyModel.js";
import Appointment from "../models/appointmentModel.js";
import User from "../models/userModel.js";
import AdminActivityLog from "../models/adminActivityLogModel.js";
import emailService from "../services/emailService.js";
import { getEmailTemplate, getListingApprovedTemplate, getListingRejectedTemplate } from "../email.js";
import { logAdminActivity } from "../utils/activityLogger.js";
import createCsvWriter from 'csv-writer';
import fs from 'fs';

const formatRecentProperties = (properties) => {
  return properties.map((property) => ({
    type: "property",
    description: `New property listed: ${property.title}`,
    timestamp: property.createdAt,
  }));
};

const formatRecentAppointments = (appointments) => {
  return appointments.map((appointment) => ({
    type: "appointment",
    description:
      appointment.userId && appointment.propertyId
        ? `${appointment.userId.name} scheduled viewing for ${appointment.propertyId.title}`
        : "Appointment scheduled (details unavailable)",
    timestamp: appointment.createdAt,
  }));
};

// Add these helper functions before the existing exports
export const getAdminStats = async (req, res) => {
  try {
    const [
      totalProperties,
      activeListings,
      totalUsers,
      pendingAppointments,
      recentActivity,
      viewsData,
    ] = await Promise.all([
      Property.count({}).catch(() => 0),
      Property.count({ status: "active" }).catch(() => 0),
      User.count({}).catch(() => 0),
      Appointment.count({ status: "pending" }).catch(() => 0),
      getRecentActivity().catch(() => []),
      getViewsData().catch(() => ({ labels: [], datasets: [] })),
    ]);

    res.json({
      success: true,
      stats: {
        totalProperties,
        activeListings,
        totalUsers,
        pendingAppointments,
        recentActivity,
        viewsData,
      },
    });
  } catch (error) {
    console.error("Admin stats error:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching admin statistics",
    });
  }
};

const getRecentActivity = async () => {
  try {
    const recentProperties = await Property.find({}, { sort: { createdAt: -1 }, limit: 5, select: 'title,created_at' });

    const recentAppointmentsRaw = await Appointment.find({}, { sort: { createdAt: -1 }, limit: 5 });
    const propertyIds = [...new Set(recentAppointmentsRaw.map(a => a.propertyId).filter(Boolean))];
    const userIds = [...new Set(recentAppointmentsRaw.map(a => a.userId).filter(Boolean))];
    const [properties, users] = await Promise.all([
      propertyIds.length ? Property.find({ _id: { $in: propertyIds } }, { select: 'title' }) : [],
      userIds.length ? User.find({ _id: { $in: userIds } }, { select: 'name' }) : []
    ]);
    const propertyMap = Object.fromEntries(properties.map(p => [p._id, p]));
    const userMap = Object.fromEntries(users.map(u => [u._id, u]));
    const recentAppointments = recentAppointmentsRaw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
      userId: a.userId ? userMap[a.userId] : null,
    }));

    // Filter out appointments with missing user or property data
    const validAppointments = recentAppointments.filter(
      (appointment) => appointment.userId && appointment.propertyId
    );

    return [
      ...formatRecentProperties(recentProperties),
      ...formatRecentAppointments(validAppointments),
    ].sort((a, b) => b.timestamp - a.timestamp);
  } catch (error) {
    console.error("Error getting recent activity:", error);
    return [];
  }
};

const getViewsData = async () => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const rows = await Stats.find({ method: 'GET', timestamp: { $gte: thirtyDaysAgo } }, { select: 'endpoint,timestamp' });
    const matched = rows.filter(r => /^\/api\/products\/single\//.test(r.endpoint));
    const countsByDay = {};
    for (const r of matched) {
      const day = new Date(r.timestamp).toISOString().split('T')[0];
      countsByDay[day] = (countsByDay[day] || 0) + 1;
    }
    const stats = Object.entries(countsByDay).map(([_id, count]) => ({ _id, count })).sort((a, b) => a._id.localeCompare(b._id));

    // Generate dates for last 30 days
    const labels = [];
    const data = [];
    for (let i = 30; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split("T")[0];
      labels.push(dateString);

      const stat = stats.find((s) => s._id === dateString);
      data.push(stat ? stat.count : 0);
    }

    return {
      labels,
      datasets: [
        {
          label: "Property Views",
          data,
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.2)",
          tension: 0.4,
          fill: true,
        },
      ],
    };
  } catch (error) {
    console.error("Error generating chart data:", error);
    return {
      labels: [],
      datasets: [
        {
          label: "Property Views",
          data: [],
          borderColor: "rgb(75, 192, 192)",
          backgroundColor: "rgba(75, 192, 192, 0.2)",
          tension: 0.4,
          fill: true,
        },
      ],
    };
  }
};

// Add these new controller functions
export const getAllAppointments = async (req, res) => {
  try {
    const raw = await Appointment.find({}, { sort: { createdAt: -1 } });
    const propertyIds = [...new Set(raw.map(a => a.propertyId).filter(Boolean))];
    const userIds = [...new Set(raw.map(a => a.userId).filter(Boolean))];
    const [properties, users] = await Promise.all([
      propertyIds.length ? Property.find({ _id: { $in: propertyIds } }, { select: 'title,location' }) : [],
      userIds.length ? User.find({ _id: { $in: userIds } }, { select: 'name,email' }) : []
    ]);
    const propertyMap = Object.fromEntries(properties.map(p => [p._id, p]));
    const userMap = Object.fromEntries(users.map(u => [u._id, u]));
    const appointments = raw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
      userId: a.userId ? userMap[a.userId] : null,
    }));

    res.json({
      success: true,
      appointments,
    });
  } catch (error) {
    console.error("Error fetching appointments:", error);
    res.status(500).json({
      success: false,
      message: "Error fetching appointments",
    });
  }
};

export const updateAppointmentStatus = async (req, res) => {
  try {
    const { appointmentId, status } = req.body;

    const appointment = await Appointment.updateById(appointmentId, { status });

    if (!appointment) {
      return res.status(404).json({
        success: false,
        message: "Appointment not found",
      });
    }

    if (appointment.propertyId) {
      appointment.propertyId = await Property.findById(appointment.propertyId);
    }
    if (appointment.userId) {
      appointment.userId = await User.findById(appointment.userId);
    }

    // Send email notification (guest bookings may have no userId)
    const recipientEmail = appointment.userId?.email || appointment.guestInfo?.email;
    if (recipientEmail) {
      try {
        await emailService.sendAppointmentStatusUpdate(recipientEmail, appointment, status);
      } catch (emailError) {
        console.error('Failed to send appointment status email:', emailError);
      }
    }

    res.json({
      success: true,
      message: `Appointment ${status} successfully`,
      appointment,
    });
  } catch (error) {
    console.error("Error updating appointment:", error);
    res.status(500).json({
      success: false,
      message: "Error updating appointment",
    });
  }
};

// ── Admin listing review ──────────────────────────────────────────────────────

/** GET /api/admin/properties/pending — FIFO queue of user-submitted listings */
export const getPendingListings = async (req, res) => {
  try {
    // Pagination parameters
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15; // Default 15 per page for admin review
    const skip = (page - 1) * limit;

    const query = { status: "pending" };

    // Get total count for pagination metadata
    const totalProperties = await Property.count(query);
    const totalPages = Math.ceil(totalProperties / limit);

    // Get properties with pagination
    const raw = await Property.find(query, {
      sort: { createdAt: 1 }, // oldest first (FIFO)
      limit,
      offset: skip,
    });
    const postedByIds = [...new Set(raw.map(p => p.postedBy).filter(Boolean))];
    const posters = postedByIds.length
      ? await User.find({ _id: { $in: postedByIds } }, { select: 'name,email' })
      : [];
    const posterMap = Object.fromEntries(posters.map(u => [u._id, u]));
    const properties = raw.map(p => ({
      ...p,
      postedBy: p.postedBy ? posterMap[p.postedBy] : null,
    }));

    res.json({
      success: true,
      properties,
      pagination: {
        currentPage: page,
        totalPages,
        totalProperties,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        limit
      }
    });
  } catch (error) {
    console.error("Error fetching pending listings:", error);
    res.status(500).json({ success: false, message: "Error fetching pending listings" });
  }
};

/** PUT /api/admin/properties/:id/approve — approve a pending listing */
export const approveListing = async (req, res) => {
  try {
    const existing = await Property.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: "Listing not found" });
    }

    const property = await Property.updateById(req.params.id, { status: "active", rejectionReason: "" });
    if (property.postedBy) {
      property.postedBy = await User.findById(property.postedBy, { select: 'name,email' });
    }

    // Email the submitter
    if (property.postedBy?.email) {
      try {
        await emailService.sendListingApproved(
          property.postedBy.email,
          property.title,
          property._id.toString()
        );
      } catch (mailErr) {
        console.error("Approval email failed (non-fatal):", mailErr.message);
      }
    }

    res.json({ success: true, message: "Listing approved", property });
  } catch (error) {
    console.error("Error approving listing:", error);
    res.status(500).json({ success: false, message: "Error approving listing" });
  }
};

/** PUT /api/admin/properties/:id/reject — reject a pending listing */
export const rejectListing = async (req, res) => {
  try {
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({ success: false, message: "Rejection reason is required" });
    }

    const existing = await Property.findById(req.params.id);

    if (!existing) {
      return res.status(404).json({ success: false, message: "Listing not found" });
    }

    const property = await Property.updateById(req.params.id, { status: "rejected", rejectionReason: reason.trim() });
    if (property.postedBy) {
      property.postedBy = await User.findById(property.postedBy, { select: 'name,email' });
    }

    // Email the submitter
    if (property.postedBy?.email) {
      try {
        await emailService.sendListingRejected(
          property.postedBy.email,
          property.title,
          reason.trim()
        );
      } catch (mailErr) {
        console.error("Rejection email failed (non-fatal):", mailErr.message);
      }
    }

    res.json({ success: true, message: "Listing rejected", property });
  } catch (error) {
    console.error("Error rejecting listing:", error);
    res.status(500).json({ success: false, message: "Error rejecting listing" });
  }
};

// ── USER MANAGEMENT ────────────────────────────────────────────────────────────

/**
 * GET /api/admin/users
 * Get all users with pagination, search, and filters
 */
export const getAllUsers = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 15;
    const skip = (page - 1) * limit;
    const status = req.query.status; // active, suspended, banned, or undefined (all)
    const search = req.query.search?.trim();
    const sortBy = req.query.sortBy || 'createdAt'; // createdAt, lastActive, name
    const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

    // Build query
    const query = {};
    if (status && ['active', 'suspended', 'banned'].includes(status)) {
      query.status = status;
    }
    if (search) {
      query.$or = [
        { name: { $regex: search } },
        { email: { $regex: search } }
      ];
    }

    // Get total count and status counts in parallel
    const [totalUsers, activeCount, suspendedCount, bannedCount] = await Promise.all([
      User.count(query),
      User.count({ status: 'active' }),
      User.count({ status: 'suspended' }),
      User.count({ status: 'banned' })
    ]);

    const totalPages = Math.ceil(totalUsers / limit);

    // Get users with sorting
    const users = await User.find(query, {
      sort: { [sortBy]: sortOrder },
      limit,
      offset: skip,
    });
    // Exclude sensitive fields
    users.forEach(u => { delete u.password; delete u.resetToken; delete u.resetTokenExpire; });

    // Get property counts for each user
    const usersWithCounts = await Promise.all(
      users.map(async (user) => {
        const propertyCount = await Property.count({ postedBy: user._id });
        return {
          ...user,
          propertyCount
        };
      })
    );

    res.json({
      success: true,
      users: usersWithCounts,
      pagination: {
        currentPage: page,
        totalPages,
        totalUsers,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        limit
      },
      statusCounts: {
        active: activeCount,
        suspended: suspendedCount,
        banned: bannedCount,
        total: activeCount + suspendedCount + bannedCount
      }
    });
  } catch (error) {
    console.error("Error fetching users:", error);
    res.status(500).json({ success: false, message: "Error fetching users" });
  }
};

/**
 * GET /api/admin/users/:id
 * Get detailed information about a specific user
 */
export const getUserDetails = async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    delete user.password;
    delete user.resetToken;
    delete user.resetTokenExpire;

    // Get user's properties and appointments in parallel
    const [properties, appointmentsRaw] = await Promise.all([
      Property.find({ postedBy: userId }, { sort: { createdAt: -1 } }),
      Appointment.find({ userId }, { sort: { createdAt: -1 }, limit: 20 })
    ]);

    const propertyIds = [...new Set(appointmentsRaw.map(a => a.propertyId).filter(Boolean))];
    const appointmentProperties = propertyIds.length
      ? await Property.find({ _id: { $in: propertyIds } }, { select: 'title,location' })
      : [];
    const propertyMap = Object.fromEntries(appointmentProperties.map(p => [p._id, p]));
    const appointments = appointmentsRaw.map(a => ({
      ...a,
      propertyId: a.propertyId ? propertyMap[a.propertyId] : null,
    }));

    res.json({
      success: true,
      user: {
        ...user,
        propertyCount: properties.length,
        appointmentCount: appointments.length
      },
      properties,
      appointments
    });
  } catch (error) {
    console.error("Error fetching user details:", error);
    res.status(500).json({ success: false, message: "Error fetching user details" });
  }
};

/**
 * PUT /api/admin/users/:id/suspend
 * Suspend a user account temporarily
 */
export const suspendUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const { days, reason } = req.body;

    // Validation
    if (!days || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        message: "Days must be between 1 and 365"
      });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Suspension reason is required"
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Calculate suspension end date
    const suspendedUntil = new Date();
    suspendedUntil.setDate(suspendedUntil.getDate() + parseInt(days));

    // Update user status
    user.status = 'suspended';
    user.suspendedUntil = suspendedUntil;
    user.suspendReason = reason.trim();
    user.suspendedAt = new Date();
    user.suspendedBy = req.admin.email;
    await User.updateById(userId, {
      status: 'suspended',
      suspendedUntil,
      suspendReason: reason.trim(),
      suspendedAt: user.suspendedAt,
      suspendedBy: req.admin.email,
    });

    // Expire all active properties
    await Property.updateMany(
      { postedBy: userId, status: 'active' },
      { status: 'expired' }
    );

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'suspend_user',
      'user',
      userId,
      user.name,
      { reason: reason.trim(), days: parseInt(days), suspendedUntil },
      req
    );

    // Send email notification (non-fatal)
    try {
      await emailService.sendUserSuspended(user.email, user.name, days, reason.trim(), suspendedUntil);
    } catch (mailErr) {
      console.error("Suspension email failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: `User suspended for ${days} days`,
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        status: user.status,
        suspendedUntil
      }
    });
  } catch (error) {
    console.error("Error suspending user:", error);
    res.status(500).json({ success: false, message: "Error suspending user" });
  }
};

/**
 * PUT /api/admin/users/:id/ban
 * Ban a user account permanently
 */
export const banUser = async (req, res) => {
  try {
    const userId = req.params.id;
    const { reason } = req.body;

    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Ban reason is required"
      });
    }

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Update user status
    user.status = 'banned';
    user.banReason = reason.trim();
    user.bannedAt = new Date();
    user.bannedBy = req.admin.email;
    await User.updateById(userId, {
      status: 'banned',
      banReason: reason.trim(),
      bannedAt: user.bannedAt,
      bannedBy: req.admin.email,
    });

    // Expire all active properties
    await Property.updateMany(
      { postedBy: userId, status: 'active' },
      { status: 'expired' }
    );

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'ban_user',
      'user',
      userId,
      user.name,
      { reason: reason.trim() },
      req
    );

    // Send email notification (non-fatal)
    try {
      await emailService.sendUserBanned(user.email, user.name, reason.trim());
    } catch (mailErr) {
      console.error("Ban email failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: "User banned successfully",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        status: user.status,
        bannedAt: user.bannedAt
      }
    });
  } catch (error) {
    console.error("Error banning user:", error);
    res.status(500).json({ success: false, message: "Error banning user" });
  }
};

/**
 * PUT /api/admin/users/:id/unban
 * Unban a user account (reactivate)
 */
export const unbanUser = async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    if (user.status !== 'banned' && user.status !== 'suspended') {
      return res.status(400).json({
        success: false,
        message: "User is not banned or suspended"
      });
    }

    // Clear ban/suspension fields
    user.status = 'active';
    await User.updateById(userId, {
      status: 'active',
      banReason: null,
      suspendReason: null,
      bannedAt: null,
      suspendedAt: null,
      suspendedUntil: null,
      bannedBy: null,
      suspendedBy: null,
    });

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'unban_user',
      'user',
      userId,
      user.name,
      {},
      req
    );

    // Send email notification (non-fatal)
    try {
      await emailService.sendUserReactivated(user.email, user.name);
    } catch (mailErr) {
      console.error("Reactivation email failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: "User account reactivated",
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        status: user.status
      }
    });
  } catch (error) {
    console.error("Error unbanning user:", error);
    res.status(500).json({ success: false, message: "Error unbanning user" });
  }
};

/**
 * DELETE /api/admin/users/:id
 * Delete a user account and all their data (cascade)
 */
export const deleteUser = async (req, res) => {
  try {
    const userId = req.params.id;

    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }

    // Delete all user's properties
    await Property.deleteMany({ postedBy: userId });

    // Delete all user's appointments
    await Appointment.deleteMany({ userId });

    // Delete the user
    await User.deleteById(userId);

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'delete_user',
      'user',
      userId,
      user.name,
      { email: user.email },
      req
    );

    res.json({
      success: true,
      message: "User and all associated data deleted successfully"
    });
  } catch (error) {
    console.error("Error deleting user:", error);
    res.status(500).json({ success: false, message: "Error deleting user" });
  }
};


// ── BULK OPERATIONS ────────────────────────────────────────────────────────────

/**
 * POST /api/admin/users/bulk-suspend
 * Suspend multiple users at once
 */
export const bulkSuspendUsers = async (req, res) => {
  try {
    const { userIds, days, reason } = req.body;

    // Validation
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "userIds array is required and cannot be empty"
      });
    }
    if (!days || days < 1 || days > 365) {
      return res.status(400).json({
        success: false,
        message: "Days must be between 1 and 365"
      });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Suspension reason is required"
      });
    }

    // Limit bulk operations to prevent abuse
    if (userIds.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Cannot suspend more than 100 users at once"
      });
    }

    const suspendedUntil = new Date();
    suspendedUntil.setDate(suspendedUntil.getDate() + parseInt(days));

    // Bulk update users
    const result = await User.updateMany(
      { _id: { $in: userIds } },
      {
        status: 'suspended',
        suspendedUntil,
        suspendReason: reason.trim(),
        suspendedAt: new Date(),
        suspendedBy: req.admin.email
      }
    );

    // Expire all properties from these users
    await Property.updateMany(
      { postedBy: { $in: userIds }, status: 'active' },
      { status: 'expired' }
    );

    // Get affected users for email notifications
    const users = await User.find({ _id: { $in: userIds } }, { select: 'name,email' });

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'bulk_suspend_users',
      'user',
      null,
      `${result.modifiedCount} users`,
      {
        reason: reason.trim(),
        days: parseInt(days),
        count: result.modifiedCount,
        affectedIds: userIds
      },
      req
    );

    // Send emails (non-fatal, use Promise.allSettled)
    try {
      await Promise.allSettled(
        users.map(user =>
          emailService.sendUserSuspended(user.email, user.name, days, reason.trim(), suspendedUntil)
        )
      );
    } catch (mailErr) {
      console.error("Bulk suspension emails failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: `${result.modifiedCount} user(s) suspended successfully`,
      count: result.modifiedCount
    });
  } catch (error) {
    console.error("Error bulk suspending users:", error);
    res.status(500).json({ success: false, message: "Error suspending users" });
  }
};

/**
 * POST /api/admin/users/bulk-ban
 * Ban multiple users at once
 */
export const bulkBanUsers = async (req, res) => {
  try {
    const { userIds, reason } = req.body;

    // Validation
    if (!Array.isArray(userIds) || userIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "userIds array is required and cannot be empty"
      });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Ban reason is required"
      });
    }

    // Limit bulk operations
    if (userIds.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Cannot ban more than 100 users at once"
      });
    }

    // Bulk update users
    const result = await User.updateMany(
      { _id: { $in: userIds } },
      {
        status: 'banned',
        banReason: reason.trim(),
        bannedAt: new Date(),
        bannedBy: req.admin.email
      }
    );

    // Expire all properties from these users
    await Property.updateMany(
      { postedBy: { $in: userIds }, status: 'active' },
      { status: 'expired' }
    );

    // Get affected users for email notifications
    const users = await User.find({ _id: { $in: userIds } }, { select: 'name,email' });

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'bulk_ban_users',
      'user',
      null,
      `${result.modifiedCount} users`,
      {
        reason: reason.trim(),
        count: result.modifiedCount,
        affectedIds: userIds
      },
      req
    );

    // Send emails (non-fatal)
    try {
      await Promise.allSettled(
        users.map(user =>
          emailService.sendUserBanned(user.email, user.name, reason.trim())
        )
      );
    } catch (mailErr) {
      console.error("Bulk ban emails failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: `${result.modifiedCount} user(s) banned successfully`,
      count: result.modifiedCount
    });
  } catch (error) {
    console.error("Error bulk banning users:", error);
    res.status(500).json({ success: false, message: "Error banning users" });
  }
};

/**
 * POST /api/admin/properties/bulk-approve
 * Approve multiple properties at once
 */
export const bulkApproveProperties = async (req, res) => {
  try {
    const { propertyIds } = req.body;

    // Validation
    if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "propertyIds array is required and cannot be empty"
      });
    }

    // Limit bulk operations
    if (propertyIds.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Cannot approve more than 100 properties at once"
      });
    }

    // Bulk update properties
    const result = await Property.updateMany(
      { _id: { $in: propertyIds } },
      { status: 'active', rejectionReason: '' }
    );

    // Get affected properties with owner info for emails
    const rawProperties = await Property.find({ _id: { $in: propertyIds } }, { select: 'title,posted_by' });
    const ownerIds = [...new Set(rawProperties.map(p => p.postedBy).filter(Boolean))];
    const owners = ownerIds.length
      ? await User.find({ _id: { $in: ownerIds } }, { select: 'name,email' })
      : [];
    const ownerMap = Object.fromEntries(owners.map(u => [u._id, u]));
    const properties = rawProperties.map(p => ({
      ...p,
      postedBy: p.postedBy ? ownerMap[p.postedBy] : null,
    }));

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'bulk_approve_properties',
      'property',
      null,
      `${result.modifiedCount} properties`,
      {
        count: result.modifiedCount,
        affectedIds: propertyIds
      },
      req
    );

    // Send emails (non-fatal)
    try {
      await Promise.allSettled(
        properties.map(property => {
          if (property.postedBy?.email) {
            return emailService.sendListingApproved(
              property.postedBy.email,
              property.title,
              property._id.toString()
            );
          }
          return Promise.resolve();
        })
      );
    } catch (mailErr) {
      console.error("Bulk approval emails failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: `${result.modifiedCount} property(ies) approved successfully`,
      count: result.modifiedCount
    });
  } catch (error) {
    console.error("Error bulk approving properties:", error);
    res.status(500).json({ success: false, message: "Error approving properties" });
  }
};

/**
 * POST /api/admin/properties/bulk-reject
 * Reject multiple properties at once
 */
export const bulkRejectProperties = async (req, res) => {
  try {
    const { propertyIds, reason } = req.body;

    // Validation
    if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "propertyIds array is required and cannot be empty"
      });
    }
    if (!reason || !reason.trim()) {
      return res.status(400).json({
        success: false,
        message: "Rejection reason is required"
      });
    }

    // Limit bulk operations
    if (propertyIds.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Cannot reject more than 100 properties at once"
      });
    }

    // Bulk update properties
    const result = await Property.updateMany(
      { _id: { $in: propertyIds } },
      {
        status: 'rejected',
        rejectionReason: reason.trim()
      }
    );

    // Get affected properties with owner info
    const rawProperties = await Property.find({ _id: { $in: propertyIds } }, { select: 'title,posted_by' });
    const ownerIds = [...new Set(rawProperties.map(p => p.postedBy).filter(Boolean))];
    const owners = ownerIds.length
      ? await User.find({ _id: { $in: ownerIds } }, { select: 'name,email' })
      : [];
    const ownerMap = Object.fromEntries(owners.map(u => [u._id, u]));
    const properties = rawProperties.map(p => ({
      ...p,
      postedBy: p.postedBy ? ownerMap[p.postedBy] : null,
    }));

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'bulk_reject_properties',
      'property',
      null,
      `${result.modifiedCount} properties`,
      {
        reason: reason.trim(),
        count: result.modifiedCount,
        affectedIds: propertyIds
      },
      req
    );

    // Send emails (non-fatal)
    try {
      await Promise.allSettled(
        properties.map(property => {
          if (property.postedBy?.email) {
            return emailService.sendListingRejected(
              property.postedBy.email,
              property.title,
              reason.trim()
            );
          }
          return Promise.resolve();
        })
      );
    } catch (mailErr) {
      console.error("Bulk rejection emails failed (non-fatal):", mailErr.message);
    }

    res.json({
      success: true,
      message: `${result.modifiedCount} property(ies) rejected successfully`,
      count: result.modifiedCount
    });
  } catch (error) {
    console.error("Error bulk rejecting properties:", error);
    res.status(500).json({ success: false, message: "Error rejecting properties" });
  }
};

/**
 * POST /api/admin/properties/bulk-delete
 * Delete multiple properties at once
 */
export const bulkDeleteProperties = async (req, res) => {
  try {
    const { propertyIds } = req.body;

    // Validation
    if (!Array.isArray(propertyIds) || propertyIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "propertyIds array is required and cannot be empty"
      });
    }

    // Limit bulk operations
    if (propertyIds.length > 100) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete more than 100 properties at once"
      });
    }

    // Bulk delete properties
    const result = await Property.deleteMany({ _id: { $in: propertyIds } });

    // Log activity
    await logAdminActivity(
      req.admin.email,
      'bulk_delete_properties',
      'property',
      null,
      `${result.deletedCount} properties`,
      {
        count: result.deletedCount,
        affectedIds: propertyIds
      },
      req
    );

    res.json({
      success: true,
      message: `${result.deletedCount} property(ies) deleted successfully`,
      count: result.deletedCount
    });
  } catch (error) {
    console.error("Error bulk deleting properties:", error);
    res.status(500).json({ success: false, message: "Error deleting properties" });
  }
};

// ── ACTIVITY LOGS ──────────────────────────────────────────────────────────────

/**
 * GET /api/admin/activity-logs
 * Get activity logs with pagination and filters
 */
export const getActivityLogs = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    // Build query from filters
    const query = {};
    
    if (req.query.action) {
      query.action = req.query.action;
    }
    if (req.query.targetType) {
      query.targetType = req.query.targetType;
    }
    if (req.query.adminEmail) {
      query.adminEmail = req.query.adminEmail;
    }
   
    // Date range filter
    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) {
        query.createdAt.$gte = new Date(req.query.startDate);
      }
      if (req.query.endDate) {
        query.createdAt.$lte = new Date(req.query.endDate);
      }
    }

    // Get total count
    const totalLogs = await AdminActivityLog.count(query);
    const totalPages = Math.ceil(totalLogs / limit);

    // Get logs
    const logs = await AdminActivityLog.find(query, {
      sort: { createdAt: -1 },
      limit,
      offset: skip,
    });

    res.json({
      success: true,
      logs,
      pagination: {
        currentPage: page,
        totalPages,
        totalLogs,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        limit
      }
    });
  } catch (error) {
    console.error("Error fetching activity logs:", error);
    res.status(500).json({ success: false, message: "Error fetching activity logs" });
  }
};

/**
 * GET /api/admin/activity-logs/export
 * Export activity logs as CSV
 */
export const exportActivityLogs = async (req, res) => {
  try {
    // Build query from filters (same as getActivityLogs)
    const query = {};
    
    if (req.query.action) query.action = req.query.action;
    if (req.query.targetType) query.targetType = req.query.targetType;
    if (req.query.adminEmail) query.adminEmail = req.query.adminEmail;
    
    if (req.query.startDate || req.query.endDate) {
      query.createdAt = {};
      if (req.query.startDate) query.createdAt.$gte = new Date(req.query.startDate);
      if (req.query.endDate) query.createdAt.$lte = new Date(req.query.endDate);
    }

    // Get all matching logs (limit to 10000 for performance)
    const logs = await AdminActivityLog.find(query, { sort: { createdAt: -1 }, limit: 10000 });

    // Convert to CSV
    const csvWriter = createCsvWriter.createObjectCsvWriter({
      path: '/tmp/activity-logs.csv',
      header: [
        { id: 'createdAt', title: 'Timestamp' },
        { id: 'adminEmail', title: 'Admin' },
        { id: 'action', title: 'Action' },
        { id: 'targetType', title: 'Target Type' },
        { id: 'targetName', title: 'Target' },
        { id: 'reason', title: 'Reason' },
        { id: 'count', title: 'Count' },
        { id: 'ipAddress', title: 'IP Address' }
      ]
    });

    // Format records
    const records = logs.map(log => ({
      createdAt: new Date(log.createdAt).toISOString(),
      adminEmail: log.adminEmail,
      action: log.action,
      targetType: log.targetType,
      targetName: log.targetName || '',
      reason: log.metadata?.reason || '',
      count: log.metadata?.count || '',
      ipAddress: log.ipAddress
    }));

    await csvWriter.writeRecords(records);

    // Send file
    res.download('/tmp/activity-logs.csv', 'activity-logs.csv', (err) => {
      if (err) {
        console.error('CSV download error:', err);
      }
      // Clean up temp file
      try {
        fs.unlinkSync('/tmp/activity-logs.csv');
      } catch (unlinkErr) {
        console.error('Failed to delete temp file:', unlinkErr);
      }
    });
  } catch (error) {
    console.error("Error exporting activity logs:", error);
    res.status(500).json({ success: false, message: "Error exporting activity logs" });
  }
};

// ── ENHANCED STATS ─────────────────────────────────────────────────────────────

/**
 * GET /api/admin/stats/users
 * Get user analytics and statistics
 */
export const getUserStats = async (req, res) => {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [
      totalUsers,
      activeUsers,
      suspendedUsers,
      bannedUsers,
      newUsersLast30Days,
      topUsers
    ] = await Promise.all([
      User.count({}).catch(() => 0),
      User.count({ status: 'active' }).catch(() => 0),
      User.count({ status: 'suspended' }).catch(() => 0),
      User.count({ status: 'banned' }).catch(() => 0),
      // New users over time (last 30 days)
      (async () => {
        try {
          const rows = await User.find({ createdAt: { $gte: thirtyDaysAgo } }, { select: 'created_at' });
          const countsByDay = {};
          for (const r of rows) {
            const day = new Date(r.createdAt).toISOString().split('T')[0];
            countsByDay[day] = (countsByDay[day] || 0) + 1;
          }
          return Object.entries(countsByDay).map(([_id, count]) => ({ _id, count })).sort((a, b) => a._id.localeCompare(b._id));
        } catch {
          return [];
        }
      })(),
      // Top users by property count
      (async () => {
        try {
          const rows = await Property.find({ postedBy: { $ne: null } }, { select: 'posted_by' });
          const countsById = {};
          for (const r of rows) {
            countsById[r.postedBy] = (countsById[r.postedBy] || 0) + 1;
          }
          const top = Object.entries(countsById).sort((a, b) => b[1] - a[1]).slice(0, 10);
          const topIds = top.map(([id]) => id);
          const users = topIds.length ? await User.find({ _id: { $in: topIds } }, { select: 'name,email' }) : [];
          const userMap = Object.fromEntries(users.map(u => [u._id, u]));
          return top.map(([id, propertyCount]) => ({
            name: userMap[id]?.name,
            email: userMap[id]?.email,
            propertyCount,
          }));
        } catch {
          return [];
        }
      })()
    ]);

    // Format new users chart data (fill missing days with 0)
    const labels = [];
    const data = [];
    for (let i = 30; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateString = date.toISOString().split('T')[0];
      labels.push(dateString);
      
      const stat = newUsersLast30Days.find(s => s._id === dateString);
      data.push(stat ? stat.count : 0);
    }

    res.json({
      success: true,
      data: {
        Total: totalUsers,
        Active: activeUsers,
        Suspended: suspendedUsers,
        Banned: bannedUsers,
        newUsersByDay: newUsersLast30Days,
        newUsersChart: {
          labels,
          datasets: [{
            label: 'New Users',
            data,
            borderColor: '#3B82F6',
            backgroundColor: 'rgba(59, 130, 246, 0.1)',
            tension: 0.4,
            fill: true
          }]
        },
        topUsers
      }
    });
  } catch (error) {
    console.error("Error fetching user stats:", error);
    res.status(500).json({ success: false, message: "Error fetching user stats" });
  }
};

/**
 * GET /api/admin/stats/properties
 * Get property analytics and statistics
 */
export const getPropertyStats = async (req, res) => {
  try {
    const [
      totalProperties,
      activeProperties,
      pendingProperties,
      rejectedProperties,
      expiredProperties,
      approvalRate
    ] = await Promise.all([
      Property.count({}).catch(() => 0),
      Property.count({ status: 'active' }).catch(() => 0),
      Property.count({ status: 'pending' }).catch(() => 0),
      Property.count({ status: 'rejected' }).catch(() => 0),
      Property.count({ status: 'expired' }).catch(() => 0),
      // Calculate approval rate
      (async () => {
        const approved = await Property.count({ status: 'active', postedBy: { $ne: null } });
        const rejected = await Property.count({ status: 'rejected' });
        const total = approved + rejected;
        return total > 0 ? ((approved / total) * 100).toFixed(1) : 0;
      })()
    ]);

    // Shared fetch for type/location tallies and average price
    const allProps = await Property.find({}, { select: 'type,location,price' }).catch(() => []);
    const typeCounts = {};
    const locationCounts = {};
    let priceSum = 0;
    for (const p of allProps) {
      if (p.type) typeCounts[p.type] = (typeCounts[p.type] || 0) + 1;
      if (p.location) locationCounts[p.location] = (locationCounts[p.location] || 0) + 1;
      priceSum += Number(p.price) || 0;
    }
    const propertiesByType = Object.entries(typeCounts)
      .map(([_id, count]) => ({ _id, count }))
      .sort((a, b) => b.count - a.count);
    const topLocations = Object.entries(locationCounts)
      .map(([_id, count]) => ({ _id, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
    const avgPrice = allProps.length ? priceSum / allProps.length : 0;

    res.json({
      success: true,
      data: {
        totalProperties,
        activeProperties,
        pendingCount: pendingProperties,
        rejectedCount: rejectedProperties,
        approvedCount: activeProperties,
        expiredProperties,
        avgPrice: Math.round(avgPrice),
        approvalRate: parseFloat(approvalRate),
        propertiesByType,
        topLocations
      }
    });
  } catch (error) {
    console.error("Error fetching property stats:", error);
    res.status(500).json({ success: false, message: "Error fetching property stats" });
  }
};

/**
 * GET /api/admin/stats/overview
 * Get enhanced overview stats for dashboard
 */
export const getEnhancedOverview = async (req, res) => {
  try {
    // Get basic stats and enhanced metrics
    const [
      totalProperties,
      activeListings,
      pendingListings,
      totalUsers,
      pendingAppointments,
      activePropertyPrices,
      appointmentCompletionRate,
      viewsData
    ] = await Promise.all([
      Property.count({}).catch(() => 0),
      Property.count({ status: 'active' }).catch(() => 0),
      Property.count({ status: 'pending' }).catch(() => 0),
      User.count({}).catch(() => 0),
      Appointment.count({ status: 'pending' }).catch(() => 0),

      // Active property prices (sum + avg computed below)
      Property.find({ status: 'active' }, { select: 'price' }).catch(() => []),

      // Appointment completion rate
      (async () => {
        try {
          const total = await Appointment.count({}).catch(() => 0);
          const completed = await Appointment.count({ status: 'completed' }).catch(() => 0);
          return total > 0 ? ((completed / total) * 100).toFixed(1) : 0;
        } catch (error) {
          return 0;
        }
      })(),

      // Get views data for charts
      getViewsData().catch(() => ({ labels: [], datasets: [] }))
    ]);

    const totalRevenue = activePropertyPrices.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
    const avgPropertyPrice = activePropertyPrices.length ? totalRevenue / activePropertyPrices.length : 0;

    res.json({
      success: true,
      data: {
        totalProperties,
        activeListings,
        pendingListings,
        totalUsers,
        pendingAppointments,
        totalPlatformValue: totalRevenue,
        avgPropertyPrice: avgPropertyPrice,
        appointmentCompletionRate: parseFloat(appointmentCompletionRate),
        viewsData
      }
    });
  } catch (error) {
    console.error("Error fetching enhanced overview:", error);
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: "Error fetching enhanced overview" });
    }
  }
};