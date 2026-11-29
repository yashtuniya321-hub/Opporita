import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Lock, Mail, Sparkles } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { supabase } from '@/lib/supabase';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/radix';

export function AuthPage() {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'register' ? 'register' : 'login';

  const { isSupabaseReady, enterDemoMode, pushToast } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setStatusMessage({
        type: 'error',
        text: 'Supabase credentials (VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY) are not configured in .env. Use Demo Mode below or configure Supabase.',
      });
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setSubmitting(false);
    if (error) {
      setStatusMessage({ type: 'error', text: error.message });
      return;
    }
    pushToast({ title: 'Signed in successfully', variant: 'success' });
    navigate('/dashboard');
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setStatusMessage({
        type: 'error',
        text: 'Supabase is not configured in .env yet. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to register real accounts.',
      });
      return;
    }
    if (password.length < 8) {
      setStatusMessage({ type: 'error', text: 'Password must be at least 8 characters.' });
      return;
    }
    setSubmitting(true);
    setStatusMessage(null);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName },
        emailRedirectTo: `${window.location.origin}/onboarding`,
      },
    });
    setSubmitting(false);
    if (error) {
      setStatusMessage({ type: 'error', text: error.message });
      return;
    }
    if (data.session) {
      navigate('/onboarding');
    } else {
      setStatusMessage({
        type: 'info',
        text: 'Account created! Please check your email inbox to verify your email address before signing in.',
      });
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) {
      setStatusMessage({ type: 'error', text: 'Supabase is not configured in .env.' });
      return;
    }
    setSubmitting(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    setSubmitting(false);
    if (error) {
      setStatusMessage({ type: 'error', text: error.message });
    } else {
      setStatusMessage({ type: 'info', text: 'Password reset link sent to your email if an account exists.' });
    }
  };

  return (
    <div className="min-h-screen bg-background px-4 py-10 flex flex-col items-center justify-center">
      <div className="w-full max-w-md space-y-5">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-white font-bold">
              PB
            </div>
            <span className="text-xl font-bold tracking-tight">PathBridge AI</span>
          </Link>
          <p className="mt-1 text-xs text-muted-foreground">Discover. Qualify. Prepare. Achieve.</p>
        </div>

        {!isSupabaseReady && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <div className="font-semibold">Supabase credentials not detected in .env</div>
                <p className="mt-0.5 text-amber-900/80 dark:text-amber-200/80">
                  Real authentication requires <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.
                  You can still explore the complete workflow immediately in isolated Hackathon Demo Mode below.
                </p>
              </div>
            </div>
          </div>
        )}

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle>Access your PathBridge workspace</CardTitle>
            <CardDescription>New registrations receive the Student role by default for security.</CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
                <TabsTrigger value="reset">Reset</TabsTrigger>
              </TabsList>

              {statusMessage && (
                <div
                  role="alert"
                  className={`mt-4 flex items-start gap-2 rounded-lg border p-3 text-xs ${
                    statusMessage.type === 'error'
                      ? 'border-red-300 bg-red-50 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200'
                      : 'border-blue-300 bg-blue-50 text-[#1E40AF] dark:border-blue-900 dark:bg-[#0F172A]/40 dark:text-[#BFDBFE]'
                  }`}
                >
                  {statusMessage.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                  )}
                  <span>{statusMessage.text}</span>
                </div>
              )}

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="student@college.edu"
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                      <Input
                        id="login-password"
                        type="password"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="pl-9"
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? 'Signing in...' : 'Sign In'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegister} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-name">Full Name</Label>
                    <Input
                      id="reg-name"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Aarav Kulkarni"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-email">Email</Label>
                    <Input
                      id="reg-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="reg-password">Password (min 8 characters)</Label>
                    <Input
                      id="reg-password"
                      type="password"
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Create a strong password"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    {submitting ? 'Creating account...' : 'Create Student Account'}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="reset">
                <form onSubmit={handleReset} className="space-y-4 pt-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="reset-email">Account Email</Label>
                    <Input
                      id="reset-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="student@college.edu"
                    />
                  </div>
                  <Button type="submit" className="w-full" disabled={submitting}>
                    Send Reset Link
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Demo Mode Card */}
        <Card className="border-primary/30 bg-primary/5">
          <CardContent className="p-4 flex flex-col gap-3">
            <div className="flex items-start gap-2.5">
              <Sparkles className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-semibold">Hackathon Judge &amp; Evaluator Demo Mode</div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Try the full 10-step student workflow immediately with isolated local demo state—separate from real user accounts.
                </p>
              </div>
            </div>
            <Button
              variant="default"
              onClick={() => {
                enterDemoMode();
                navigate('/dashboard');
              }}
              className="w-full"
            >
              Enter Hackathon Demo Mode <ArrowRight className="h-4 w-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
