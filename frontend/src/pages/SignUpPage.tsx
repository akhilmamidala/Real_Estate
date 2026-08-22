import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, ArrowLeft } from 'lucide-react';
import AuthHeader from '../components/auth/AuthHeader';
import SignUpForm from '../components/auth/SignUpForm';
import { useAuth } from '../contexts/AuthContext';

const SignUpPage: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [verificationEmail, setVerificationEmail] = useState<string | null>(null);

  const handleSignUp = async (formData: any) => {
    try {
      setError(null);
      const fullName = `${formData.firstName} ${formData.lastName}`.trim();
      const result = await register(fullName, formData.email, '', formData.password);
      if (result?.requiresVerification) {
        setVerificationEmail(formData.email);
      } else {
        navigate('/');
      }
    } catch (err: any) {
      setError(err.response?.data?.message || err.message || 'Registration failed. Please try again.');
    }
  };

  if (verificationEmail) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4">
        <div className="max-w-[520px] w-full">
          <AuthHeader />
          <div className="bg-card border border-border rounded-2xl p-8 shadow-xl text-center">
            <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <Mail className="w-8 h-8 text-accent" />
            </div>
            <h1 className="font-syne font-bold text-2xl text-foreground mb-3">
              Check Your Email
            </h1>
            <p className="font-manrope font-extralight text-sm text-muted-foreground mb-2">
              We've sent a verification link to
            </p>
            <p className="font-manrope font-semibold text-accent mb-4">{verificationEmail}</p>
            <p className="font-manrope font-extralight text-sm text-muted-foreground mb-6">
              Click the link in the email to activate your account. The link expires in 24 hours.
            </p>
            <Link
              to="/signin"
              className="w-full inline-block bg-accent text-accent-foreground font-manrope font-bold py-3 rounded-xl hover:brightness-90 transition-[filter] text-center active:scale-[0.96]"
            >
              Go to Sign In
            </Link>
          </div>
          <div className="text-center mt-6">
            <Link
              to="/"
              className="inline-flex items-center gap-2 font-manrope font-medium text-sm text-muted-foreground hover:text-accent transition-[color]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4">
      <div className="max-w-[520px] w-full">
        {/* Logo */}
        <AuthHeader />

        {/* Sign Up Card */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
          {/* Header */}
          <div className="text-center mb-8">
            <h1 className="font-syne font-bold text-3xl text-foreground mb-2">
              Create Account
            </h1>
            <p className="font-manrope font-extralight text-sm text-muted-foreground">
              Join BuildEstate and find your dream home
            </p>
          </div>

          {/* Error */}
          {error && (
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 mb-4">
              <p className="font-manrope text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* Form */}
          <SignUpForm onSubmit={handleSignUp} />

          {/* Sign In Link */}
          <p className="text-center font-manrope font-extralight text-sm text-muted-foreground">
            Already have an account?{' '}
            <Link
              to="/signin"
              className="font-semibold text-accent hover:brightness-90 transition-[filter]"
            >
              Sign In
            </Link>
          </p>
        </div>

        {/* Back to Home */}
        <div className="text-center mt-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 font-manrope font-medium text-sm text-muted-foreground hover:text-accent transition-[color]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
};

export default SignUpPage;