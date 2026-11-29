import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Eye,
  EyeOff,
  Info,
  Lock,
  Mail,
  Moon,
  Sparkles,
  Sun,
  User,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { OpportiaLogo } from '@/components/shared/OpportiaLogo';
import { AppleSilkBackground } from '@/components/shared/AppleSilkBackground';
import { WelcomeSequence } from '@/components/auth/WelcomeSequence';
import { useApp } from '@/contexts/AppContext';
import { getStoredAuthUser, hasUsedGuestAccess } from '@/lib/localAuth';
import { cn } from '@/lib/utils';

type AuthMode = 'login' | 'signup';

function getSafeRedirect(raw: string | null): string {
  if (!raw) return '/dashboard';
  if (raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/auth')) {
    return raw;
  }
  return '/dashboard';
}

export function AuthPage() {
  const { authUser, student, darkMode, setDarkMode, loginAccount, signUpAccount } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialMode: AuthMode = searchParams.get('mode') === 'signup' ? 'signup' : 'login';
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [welcomeState, setWelcomeState] = useState<{
    variant: 'signup' | 'returning';
    studentName: string;
  } | null>(null);
  const authSubmitInProgressRef = useRef(false);

  const redirectTarget = useMemo(
    () => getSafeRedirect(searchParams.get('redirect')),
    [searchParams]
  );
  const hasExplicitRedirect = Boolean(searchParams.get('redirect'));
  const returningGuest = useMemo(() => hasUsedGuestAccess(), []);

  useEffect(() => {
    const paramMode = searchParams.get('mode');
    if (paramMode === 'signup' || paramMode === 'login') {
      setMode(paramMode);
    }
  }, [searchParams]);

  useEffect(() => {
    if (authUser && !welcomeState && !authSubmitInProgressRef.current) {
      navigate(redirectTarget, { replace: true });
    }
  }, [authUser, welcomeState, navigate, redirectTarget]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('mode', nextMode);
    setSearchParams(nextParams, { replace: true });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (mode === 'signup' && password !== confirmPassword) {
      setError('Passwords do not match. Please re-enter them.');
      return;
    }

    setSubmitting(true);
    authSubmitInProgressRef.current = true;
    try {
      const result =
        mode === 'login'
          ? await loginAccount(email, password)
          : await signUpAccount(fullName, email, password);

      if (!result.ok) {
        authSubmitInProgressRef.current = false;
        setError(result.error || 'Authentication failed. Please check your details.');
        return;
      }

      if (mode === 'signup') {
        setWelcomeState({ variant: 'signup', studentName: fullName.trim() });
      } else {
        const loggedUser = getStoredAuthUser();
        setWelcomeState({
          variant: 'returning',
          studentName: loggedUser?.fullName || email.split('@')[0] || 'Student',
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (welcomeState) {
    return (
      <WelcomeSequence
        studentName={welcomeState.studentName}
        variant={welcomeState.variant}
        onComplete={() => {
          if (welcomeState.variant === 'signup') {
            navigate(student.onboardingCompleted ? '/dashboard' : '/onboarding', {
              replace: true,
            });
          } else {
            navigate(redirectTarget, { replace: true });
          }
        }}
        onDashboardFallback={
          welcomeState.variant === 'signup'
            ? () => navigate('/dashboard', { replace: true })
            : undefined
        }
      />
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background text-foreground flex flex-col">
      {/* Continuously flowing purple waves & ambient midnight-purple glow */}
      <AppleSilkBackground />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(91,33,182,0.16),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(139,92,246,0.14),transparent_55%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(109,40,217,0.28),transparent_60%),radial-gradient(ellipse_at_bottom_right,rgba(76,29,149,0.32),transparent_55%)]"
      />

      {/* Top bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-4 sm:px-6 pt-5">
        <Link to="/" aria-label="Opportia Home" className="inline-flex items-center gap-2">
          <OpportiaLogo />
        </Link>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Toggle dark mode"
            onClick={() => setDarkMode(!darkMode)}
            className="rounded-full border border-border/80 bg-card/70 p-2 text-muted-foreground backdrop-blur-md hover:text-foreground transition-colors"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>
          <Button
            variant="ghost"
            size="sm"
            className="rounded-full text-xs text-muted-foreground hover:text-foreground"
            onClick={() => navigate('/')}
          >
            <ArrowLeft className="h-3.5 w-3.5 mr-1" /> Home
          </Button>
        </div>
      </header>

      {/* Center Glassmorphism Auth Card */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-8 sm:py-12">
        <div className="relative w-full max-w-md">
          {/* Soft ambient purple halo behind card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-4 rounded-[32px] bg-gradient-to-tr from-[#5B21B6]/25 via-[#A78BFA]/20 to-[#3B0764]/25 blur-2xl opacity-80 dark:opacity-100"
          />

          {/* Subtle animated gradient border */}
          <div className="auth-glow-border relative rounded-[26px] p-[1.5px] shadow-2xl shadow-[#25104F]/15 dark:shadow-[#090414]/60">
            <div className="rounded-[24.5px] bg-white/80 dark:bg-[#130A26]/85 backdrop-blur-2xl px-6 py-7 sm:px-8 sm:py-8">
              {/* Header */}
              <div className="text-center space-y-1.5">
                <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-[#5B21B6]/25 bg-[#E9DDFB]/60 px-3 py-1 text-[11px] font-medium text-[#5B21B6] dark:border-[#A78BFA]/30 dark:bg-[#5B21B6]/25 dark:text-[#E9DDFB]">
                  <Sparkles className="h-3 w-3" />
                  <span>Opportia Student Access</span>
                </div>
                <h1 className="font-serif text-2xl sm:text-3xl tracking-tight text-foreground pt-1 transition-all duration-300">
                  {mode === 'login' ? 'Welcome back' : 'Create your account'}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  {hasExplicitRedirect || returningGuest
                    ? 'Sign in or create a local account to continue where you left off.'
                    : 'Save roadmaps, track applications, and check eligibility anytime.'}
                </p>
              </div>

              {/* Sliding Pill Switcher */}
              <div
                role="tablist"
                aria-label="Authentication mode"
                className="relative mt-6 grid grid-cols-2 rounded-full border border-border/80 bg-muted/60 p-1 backdrop-blur-sm"
              >
                <div
                  aria-hidden="true"
                  className={cn(
                    'absolute top-1 bottom-1 w-[calc(50%-4px)] rounded-full bg-[#5B21B6] shadow-sm transition-transform duration-300 ease-out',
                    mode === 'signup' ? 'translate-x-[calc(100%+4px)]' : 'translate-x-0'
                  )}
                />
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={cn(
                    'relative z-10 rounded-full py-2 text-xs sm:text-sm font-medium transition-colors duration-200',
                    mode === 'login' ? 'text-white' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Login
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'signup'}
                  onClick={() => switchMode('signup')}
                  className={cn(
                    'relative z-10 rounded-full py-2 text-xs sm:text-sm font-medium transition-colors duration-200',
                    mode === 'signup' ? 'text-white' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  Sign Up
                </button>
              </div>

              {/* Form */}
              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {/* Full Name (smoothly expands in Sign Up mode) */}
                <div
                  className={cn(
                    'grid transition-all duration-300 ease-out',
                    mode === 'signup' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  )}
                >
                  <div className="overflow-hidden">
                    <label htmlFor="auth-fullname" className="block text-xs font-medium text-foreground mb-1.5">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="auth-fullname"
                        type="text"
                        autoComplete="name"
                        placeholder="Aarav Sharma"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        required={mode === 'signup'}
                        tabIndex={mode === 'signup' ? 0 : -1}
                        className="pl-9 h-10 rounded-xl bg-background/70 border-border/80 focus-visible:ring-[#5B21B6]"
                      />
                    </div>
                  </div>
                </div>

                {/* Email */}
                <div>
                  <label htmlFor="auth-email" className="block text-xs font-medium text-foreground mb-1.5">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      placeholder="you@college.edu"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-9 h-10 rounded-xl bg-background/70 border-border/80 focus-visible:ring-[#5B21B6]"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="auth-password" className="block text-xs font-medium text-foreground mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      placeholder={mode === 'signup' ? 'Minimum 6 characters' : 'Enter your password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="pl-9 pr-10 h-10 rounded-xl bg-background/70 border-border/80 focus-visible:ring-[#5B21B6]"
                    />
                    <button
                      type="button"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password (smoothly expands in Sign Up mode) */}
                <div
                  className={cn(
                    'grid transition-all duration-300 ease-out',
                    mode === 'signup' ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 pointer-events-none'
                  )}
                >
                  <div className="overflow-hidden">
                    <label htmlFor="auth-confirm-password" className="block text-xs font-medium text-foreground mb-1.5">
                      Confirm Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="auth-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required={mode === 'signup'}
                        tabIndex={mode === 'signup' ? 0 : -1}
                        className="pl-9 h-10 rounded-xl bg-background/70 border-border/80 focus-visible:ring-[#5B21B6]"
                      />
                    </div>
                  </div>
                </div>

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-destructive/40 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive"
                  >
                    {error}
                  </div>
                )}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="w-full h-11 rounded-full bg-[#5B21B6] text-white hover:bg-[#4C1D95] shadow-md shadow-[#5B21B6]/25 transition-all duration-200"
                >
                  {submitting
                    ? mode === 'login'
                      ? 'Logging in...'
                      : 'Creating account...'
                    : mode === 'login'
                      ? 'Login to Opportia'
                      : 'Create Account'}
                  <ArrowRight className="h-4 w-4 ml-1.5" />
                </Button>
              </form>

              {/* Browser-local account disclosure */}
              <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-border/70 bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
                <Info className="h-4 w-4 shrink-0 text-[#5B21B6] dark:text-[#A78BFA] mt-0.5" />
                <span>
                  <strong className="text-foreground">Browser-local account:</strong> Your account and saved progress are stored locally in this browser&apos;s <code className="text-[10px]">localStorage</code> only. Clearing browser data or switching devices will not sync your account.
                </span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
