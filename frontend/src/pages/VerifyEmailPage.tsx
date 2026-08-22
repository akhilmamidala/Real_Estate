import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { CheckCircle, XCircle, Loader, ArrowLeft } from 'lucide-react';
import AuthHeader from '../components/auth/AuthHeader';
import { userAPI } from '../services/api';
import { useAuth } from '../contexts/AuthContext';

type VerificationStatus = 'loading' | 'success' | 'error';

const VerifyEmailPage: React.FC = () => {
  const { token } = useParams<{ token: string }>();
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  const [status, setStatus] = useState<VerificationStatus>('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const verifyEmail = async () => {
      if (!token) {
        setStatus('error');
        setMessage('Invalid verification link. No token provided.');
        return;
      }

      try {
        const { data } = await userAPI.verifyEmail(token);
        if (data.success) {
          setStatus('success');
          setMessage(data.message || 'Your email has been verified successfully!');
          // If backend returned a token, log the user in automatically
          if (data.token && data.user) {
            localStorage.setItem('buildestate_token', data.token);
            localStorage.setItem('buildestate_user', JSON.stringify(data.user));
            updateUser(data.user);
            setTimeout(() => navigate('/'), 3000);
          } else {
            setTimeout(() => navigate('/signin'), 4000);
          }
        } else {
          setStatus('error');
          setMessage(data.message || 'Verification failed. Please try again.');
        }
      } catch (error: any) {
        console.error('Email verification error:', error);
        setStatus('error');
        setMessage(
          error.response?.data?.message ||
          'Verification failed. The link may have expired or is invalid.'
        );
      }
    };

    verifyEmail();
  }, [token, navigate, updateUser]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center py-12 px-4">
      <div className="max-w-[480px] w-full">
        {/* Logo */}
        <AuthHeader />

        {/* Card */}
        <div className="bg-card border border-border rounded-2xl p-8 shadow-xl">
          {status === 'loading' && (
            <div className="text-center py-8">
              <div className="w-16 h-16 bg-accent/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader className="w-8 h-8 text-accent animate-spin" />
              </div>
              <h1 className="font-syne font-bold text-2xl text-foreground mb-3">
                Verifying Your Email
              </h1>
              <p className="font-manrope font-extralight text-sm text-muted-foreground">
                Please wait while we verify your email address...
              </p>
            </div>
          )}

          {status === 'success' && (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-green-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <CheckCircle className="w-8 h-8 text-green-500" />
              </div>
              <h1 className="font-syne font-bold text-2xl text-foreground mb-3">
                Email Verified!
              </h1>
              <p className="font-manrope font-extralight text-sm text-muted-foreground mb-6">
                {message}
              </p>
              <p className="font-manrope text-xs text-muted-foreground mb-6">
                Redirecting you now...
              </p>
              <Link
                to="/signin"
                className="w-full inline-block bg-accent text-accent-foreground font-manrope font-bold py-3 rounded-xl hover:brightness-90 transition-[filter,transform] text-center active:scale-[0.96]"
              >
                Sign In Now
              </Link>
            </div>
          )}

          {status === 'error' && (
            <div className="text-center py-4">
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-6">
                <XCircle className="w-8 h-8 text-destructive" />
              </div>
              <h1 className="font-syne font-bold text-2xl text-foreground mb-3">
                Verification Failed
              </h1>
              <p className="font-manrope font-extralight text-sm text-muted-foreground mb-6">
                {message}
              </p>
              <div className="space-y-3">
                <Link
                  to="/signin"
                  className="w-full inline-block bg-accent text-accent-foreground font-manrope font-bold py-3 rounded-xl hover:brightness-90 transition-[filter,transform] text-center active:scale-[0.96]"
                >
                  Try Signing In
                </Link>
                <p className="font-manrope text-xs text-muted-foreground">
                  If your link expired, signing in will send a new verification email.
                </p>
              </div>
            </div>
          )}

          {/* Back to Home */}
          <Link
            to="/"
            className="flex items-center justify-center gap-2 mt-6 font-manrope font-medium text-sm text-muted-foreground hover:text-accent transition-[color]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default VerifyEmailPage;
