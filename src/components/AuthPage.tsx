import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Eye, EyeOff, Lock, Mail, RefreshCw, User as UserIcon } from 'lucide-react';
import { motion } from 'motion/react';
import { User } from 'firebase/auth';
import { AddressAutocompleteInput } from './AddressAutocompleteInput';

interface AuthPageProps {
  currentUser: User | null;
  isAdmin?: boolean;
  googleSignInEnabled: boolean;
  initialMode?: 'login' | 'register';
  onBack: () => void;
  onOpenAdmin?: () => void;
  onLoginEmail: (email: string, password: string) => Promise<void>;
  onRegisterEmail: (payload: {
    displayName: string;
    email: string;
    password: string;
    phone: string;
    shippingAddress: string;
  }) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
  onResendVerification: () => Promise<void>;
  onRefreshVerification: () => Promise<boolean>;
  onGoogleSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onDone: () => void;
}

export const AuthPage: React.FC<AuthPageProps> = ({
  currentUser,
  isAdmin = false,
  googleSignInEnabled,
  initialMode = 'login',
  onBack,
  onOpenAdmin,
  onLoginEmail,
  onRegisterEmail,
  onResetPassword,
  onResendVerification,
  onRefreshVerification,
  onGoogleSignIn,
  onSignOut,
  onDone,
}) => {
  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [homeAddress, setHomeAddress] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');

    if (mode === 'reset') {
      if (!email.trim()) {
        setErrorMsg('Enter your account email address.');
        return;
      }
      setSubmitting(true);
      try {
        await onResetPassword(email.trim());
        setInfoMsg('Password reset instructions have been sent to your email.');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not send reset email.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'register') {
      if (!displayName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      if (homeAddress.trim().length < 5) {
        setErrorMsg('Please enter or select your home delivery address.');
        return;
      }
      setSubmitting(true);
      try {
        await onRegisterEmail({
          displayName: displayName.trim(),
          email: email.trim(),
          password,
          phone: phone.trim(),
          shippingAddress: homeAddress.trim(),
        });
        setInfoMsg('Account created! Please check your email inbox to verify your address.');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Registration failed.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Login mode
    setSubmitting(true);
    try {
      await onLoginEmail(email.trim(), password);
      onDone();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  // Signed in but email verification pending
  if (currentUser && !currentUser.emailVerified) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D] py-10 px-4 sm:px-6 lg:px-10">
        <div className="max-w-lg mx-auto space-y-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </button>

          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
          >
            <div className="space-y-2">
              <p className="text-xs font-medium uppercase tracking-widest text-[#B88B4A]">
                Verify Your Email
              </p>
              <h1 className="font-display text-3xl font-semibold text-[#23141D]">
                One quick confirmation
              </h1>
              <p className="text-sm text-[#6E5863] leading-relaxed">
                We sent a verification link to <strong className="text-[#23141D]">{currentUser.email}</strong>.
                Click the link in your inbox (or spam folder), then tap below to activate your account and orders.
              </p>
            </div>

            {infoMsg && (
              <p className="text-xs text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] rounded-lg p-3">
                {infoMsg}
              </p>
            )}
            {errorMsg && (
              <p className="text-xs text-[#9B3B4E] bg-white border border-[#9B3B4E]/30 rounded-lg p-3">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  setErrorMsg('');
                  setInfoMsg('');
                  try {
                    const verified = await onRefreshVerification();
                    if (verified) {
                      onDone();
                    } else {
                      setErrorMsg('Email is not verified yet. Please click the link sent to your inbox first.');
                    }
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="flex-1 py-2 px-4 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] inline-flex items-center justify-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                I&apos;ve Verified — Continue
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setSubmitting(true);
                  setErrorMsg('');
                  try {
                    await onResendVerification();
                    setInfoMsg('Verification email resent! Please check your inbox.');
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Unable to resend right now.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="py-2 px-3.5 rounded-lg text-xs font-medium border border-[#E6D9D5] text-[#23141D] hover:bg-[#F4ECE9]"
              >
                Resend Link
              </button>
            </div>

            <div className="pt-3 border-t border-[#E6D9D5] flex justify-between items-center text-xs text-[#6E5863]">
              <span>Wrong email address?</span>
              <button
                type="button"
                onClick={onSignOut}
                className="text-[#5E2347] font-medium hover:underline"
              >
                Sign Out
              </button>
            </div>
          </motion.div>
        </div>
      </div>
    );
  }

  // Already signed in & verified
  if (currentUser && currentUser.emailVerified) {
    return (
      <div className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D] py-10 px-4 sm:px-6 lg:px-10">
        <div className="max-w-lg mx-auto space-y-6">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Storefront
          </button>

          <div className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 space-y-4 shadow-xs">
            <div className="flex items-center gap-3 text-[#5E2347]">
              <CheckCircle2 className="w-6 h-6 shrink-0" />
              <div>
                <h1 className="font-display text-2xl font-semibold text-[#23141D]">
                  Signed in as {currentUser.displayName || currentUser.email}
                </h1>
                <p className="text-xs text-[#6E5863]">{currentUser.email}</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2.5 pt-2">
              {isAdmin && onOpenAdmin && (
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="px-4 py-2 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835]"
                >
                  Open Admin Studio
                </button>
              )}
              <button
                type="button"
                onClick={onDone}
                className={`px-4 py-2 rounded-lg text-xs font-medium ${
                  isAdmin && onOpenAdmin
                    ? 'border border-[#E6D9D5] text-[#23141D] hover:bg-[#F4ECE9]'
                    : 'bg-[#5E2347] text-white hover:bg-[#471835]'
                }`}
              >
                Continue Shopping
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="px-4 py-2 rounded-lg text-xs font-medium border border-[#E6D9D5] text-[#23141D] hover:bg-[#F4ECE9]"
              >
                Sign Out
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#FAF7F5] text-[#23141D] py-8 sm:py-12 px-4 sm:px-6 lg:px-10">
      <div className="max-w-md mx-auto space-y-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E2347] hover:text-[#471835]"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Storefront
        </button>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          className="bg-white border border-[#E6D9D5] rounded-2xl p-6 sm:p-8 space-y-5 shadow-xs"
        >
          <div className="space-y-1">
            <p className="text-[11px] font-medium uppercase tracking-widest text-[#B88B4A]">
              Collector Account
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#23141D]">
              {mode === 'register'
                ? 'Create your account'
                : mode === 'reset'
                ? 'Reset password'
                : 'Sign in with email'}
            </h1>
            <p className="text-xs text-[#6E5863]">
              {mode === 'register'
                ? 'Register with your email, password, and worldwide home delivery address.'
                : mode === 'reset'
                ? 'Enter your email and we will send you a password reset link.'
                : 'Access your adoptions, custom doll commissions, and delivery details.'}
            </p>
          </div>

          {mode !== 'reset' && (
            <div className="grid grid-cols-2 p-1 bg-[#F4ECE9] rounded-lg border border-[#E6D9D5]">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'login'
                    ? 'bg-white text-[#5E2347] shadow-xs'
                    : 'text-[#6E5863] hover:text-[#23141D]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className={`py-1.5 text-xs font-medium rounded-md transition-colors ${
                  mode === 'register'
                    ? 'bg-white text-[#5E2347] shadow-xs'
                    : 'text-[#6E5863] hover:text-[#23141D]'
                }`}
              >
                Create Account
              </button>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3.5">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-medium text-[#23141D] mb-1">
                  Full Name
                </label>
                <div className="relative">
                  <UserIcon className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Clara Bennett"
                    className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#23141D] mb-1">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="collector@example.com"
                  autoComplete="email"
                  className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                />
              </div>
            </div>

            {mode !== 'reset' && (
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-xs font-medium text-[#23141D]">Password</label>
                  {mode === 'login' && (
                    <button
                      type="button"
                      onClick={() => {
                        setMode('reset');
                        setErrorMsg('');
                        setInfoMsg('');
                      }}
                      className="text-[11px] text-[#5E2347] hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'register' ? 'At least 6 characters' : 'Enter password'}
                    autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                    className="w-full pl-9 pr-10 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6E5863] hover:text-[#23141D] p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            )}

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8C6D79] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      autoComplete="new-password"
                      className="w-full pl-9 pr-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Phone Number (Optional)
                  </label>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+1 (555) 234-8910"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-[#E6D9D5] rounded-lg focus:outline-none focus:border-[#5E2347]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#23141D] mb-1">
                    Home / Delivery Address (Worldwide)
                  </label>
                  <AddressAutocompleteInput
                    required
                    value={homeAddress}
                    onChange={setHomeAddress}
                    placeholder="Start typing street, city, or country..."
                  />
                </div>
              </>
            )}

            {errorMsg && (
              <p className="text-xs text-[#9B3B4E] bg-[#FAF3F5] border border-[#9B3B4E]/30 rounded-lg p-2.5">
                {errorMsg}
              </p>
            )}
            {infoMsg && (
              <p className="text-xs text-[#5E2347] bg-[#FAF3F5] border border-[#E6D9D5] rounded-lg p-2.5">
                {infoMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="btn-shine w-full py-2 px-4 rounded-lg text-xs font-medium bg-[#5E2347] text-white hover:bg-[#471835] disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'register'
                ? 'Create Account'
                : mode === 'reset'
                ? 'Send Reset Email'
                : 'Sign In'}
            </button>

            {mode === 'reset' && (
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setErrorMsg('');
                  setInfoMsg('');
                }}
                className="w-full py-1.5 text-xs text-[#5E2347] hover:underline"
              >
                Return to Sign In
              </button>
            )}
          </form>

          {googleSignInEnabled && mode !== 'reset' && (
            <div className="pt-3 border-t border-[#E6D9D5] space-y-2.5">
              <p className="text-[11px] text-center text-[#6E5863]">Or continue with</p>
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  setErrorMsg('');
                  setSubmitting(true);
                  try {
                    await onGoogleSignIn();
                    onDone();
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Google Sign-In cancelled.');
                  } finally {
                    setSubmitting(false);
                  }
                }}
                className="w-full py-2 px-4 rounded-lg text-xs font-medium border border-[#E6D9D5] bg-[#FAF7F5] text-[#23141D] hover:bg-[#F4ECE9] transition-colors"
              >
                Continue with Google
              </button>
            </div>
          )}
        </motion.div>
      </div>
    </div>
  );
};
