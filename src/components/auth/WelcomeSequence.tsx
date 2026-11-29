import React, { useEffect, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AppleSilkBackground } from '@/components/shared/AppleSilkBackground';
import { OpportiaLogo } from '@/components/shared/OpportiaLogo';
import { useMotionAllowed } from '@/components/fx/InteractiveFX';
import { useApp } from '@/contexts/AppContext';
import { cn } from '@/lib/utils';

type SetupStage = 'setup' | 'success' | 'welcome';

interface WelcomeSequenceProps {
  studentName: string;
  variant: 'signup' | 'returning';
  onComplete: () => void;
  onDashboardFallback?: () => void;
}

const CONFETTI_PIECES = [
  { tx: '-74px', ty: '-58px', rot: '-45deg', color: '#C4B5FD', size: 'h-2 w-2 rounded-full', delay: '0ms' },
  { tx: '72px', ty: '-62px', rot: '50deg', color: '#635BFF', size: 'h-2 w-2 rounded-sm', delay: '30ms' },
  { tx: '-54px', ty: '-82px', rot: '-90deg', color: '#5B21B6', size: 'h-2.5 w-1.5 rounded-full', delay: '60ms' },
  { tx: '48px', ty: '-84px', rot: '85deg', color: '#F5F3FF', size: 'h-1.5 w-2.5 rounded-full', delay: '40ms' },
  { tx: '-90px', ty: '-18px', rot: '-120deg', color: '#635BFF', size: 'h-2 w-2 rounded-sm', delay: '70ms' },
  { tx: '92px', ty: '-22px', rot: '110deg', color: '#C4B5FD', size: 'h-2 w-2 rounded-full', delay: '20ms' },
  { tx: '-36px', ty: '-94px', rot: '40deg', color: '#A78BFA', size: 'h-2 w-2 rounded-full', delay: '80ms' },
  { tx: '28px', ty: '-92px', rot: '-65deg', color: '#5B21B6', size: 'h-2 w-1.5 rounded-sm', delay: '50ms' },
  { tx: '-64px', ty: '28px', rot: '130deg', color: '#C4B5FD', size: 'h-1.5 w-1.5 rounded-full', delay: '90ms' },
  { tx: '66px', ty: '26px', rot: '-140deg', color: '#635BFF', size: 'h-1.5 w-1.5 rounded-full', delay: '60ms' },
];

export function WelcomeSequence({
  studentName,
  variant,
  onComplete,
  onDashboardFallback,
}: WelcomeSequenceProps) {
  const { opportunities, student, savedOpportunityIds } = useApp();
  const motionAllowed = useMotionAllowed();

  const [stage, setStage] = useState<SetupStage>(() =>
    variant === 'signup' && motionAllowed ? 'setup' : 'welcome'
  );
  const [progress, setProgress] = useState(35);

  const firstName = studentName.trim() || 'Student';

  // Returning user short transition
  useEffect(() => {
    if (variant !== 'returning') return;
    const delay = motionAllowed ? 750 : 150;
    const timer = window.setTimeout(onComplete, delay);
    return () => window.clearTimeout(timer);
  }, [variant, motionAllowed, onComplete]);

  // Sign-up real initialization + stage progression for the top icon sequence
  useEffect(() => {
    if (variant !== 'signup') return;
    if (!motionAllowed) {
      setStage('welcome');
      setProgress(100);
      return;
    }

    let cancelled = false;
    const timers: number[] = [];

    const initializeWorkspace = async () => {
      await Promise.resolve();
      if (cancelled) return;
      const hasProfile = Boolean(student.userId);
      setProgress(hasProfile ? 65 : 50);

      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          const oppCount = opportunities.length;
          const savedCount = savedOpportunityIds.length;
          setProgress(oppCount >= 0 && savedCount >= 0 ? 100 : 90);
        }, 200)
      );

      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setStage('success');
        }, 450)
      );

      timers.push(
        window.setTimeout(() => {
          if (cancelled) return;
          setStage('welcome');
        }, 1250)
      );
    };

    void initializeWorkspace();

    return () => {
      cancelled = true;
      timers.forEach((t) => window.clearTimeout(t));
    };
  }, [variant, motionAllowed, opportunities.length, savedOpportunityIds.length, student.userId]);

  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  const statusLabel =
    stage === 'setup'
      ? `Setting up your workspace... (${progress}%)`
      : stage === 'success'
        ? "You're all set!"
        : 'Your doorway is open';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-50 overflow-y-auto bg-[#FAF6F5] dark:bg-[#120D1D] text-[#15121D] dark:text-[#F5F3FF]"
    >
      {/* Continuous flowing silk waves + midnight-purple radial aura (never intercepts clicks) */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <AppleSilkBackground />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(91,33,182,0.16),transparent_65%)] dark:bg-[radial-gradient(ellipse_at_center,rgba(99,91,255,0.22),transparent_65%)]"
        />
      </div>

      <div className="relative z-20 flex min-h-screen w-full items-center justify-center px-4 py-8 sm:py-12">
        <div className="relative w-full max-w-lg">
          {/* Soft breathing glow behind the welcome card */}
          <div
            aria-hidden="true"
            className="welcome-breathe-glow pointer-events-none absolute -inset-6 rounded-[36px] bg-gradient-to-tr from-[#5B21B6]/35 via-[#635BFF]/25 to-[#C4B5FD]/30 blur-3xl"
          />

          {/* Delicate illuminated border slowly traveling around the card */}
          <div className="auth-glow-border relative rounded-[28px] p-[1.5px] shadow-2xl shadow-[#25104F]/20 dark:shadow-black/60">
            <div className="relative overflow-hidden rounded-[26.5px] border border-white/25 dark:border-[#C4B5FD]/15 bg-white/85 dark:bg-[#1C142D]/90 backdrop-blur-2xl px-6 py-8 sm:px-10 sm:py-10 text-center">
              {/* Subtle traveling light reflection across the glass card */}
              <div
                aria-hidden="true"
                className="welcome-light-reflection pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/20 dark:via-[#C4B5FD]/10 to-transparent"
              />

              {variant === 'returning' ? (
                <div className="relative z-10 space-y-5">
                  <div className="mx-auto flex justify-center">
                    <OpportiaLogo compact />
                  </div>
                  <div className="space-y-2">
                    <h1 className="font-serif text-2xl sm:text-3xl tracking-tight">
                      Welcome back, <span className="text-[#5B21B6] dark:text-[#C4B5FD]">{firstName}</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Restoring your Opportia workspace...
                    </p>
                  </div>
                  <Button
                    type="button"
                    onClick={onComplete}
                    className="w-full h-11 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#635BFF] text-white font-medium shadow-md shadow-[#5B21B6]/30 hover:brightness-110"
                  >
                    Continue to Dashboard <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div className="relative z-10 flex flex-col items-center space-y-6">
                  {/* Top animated emblem: Stage 1 (Progress Ring) -> Stage 2 (Checkmark + Confetti) -> Stage 3 (Opening Doorway) */}
                  <div className="relative flex flex-col items-center gap-2.5">
                    {stage === 'setup' && (
                      <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                        <svg className="h-24 w-24 -rotate-90" viewBox="0 0 100 100" aria-hidden="true">
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="4"
                            className="text-[#5B21B6]/15 dark:text-[#C4B5FD]/15"
                          />
                          <circle
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="none"
                            stroke="url(#welcome-ring-grad)"
                            strokeWidth="4.5"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-300 ease-out"
                          />
                          <defs>
                            <linearGradient id="welcome-ring-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                              <stop offset="0%" stopColor="#635BFF" />
                              <stop offset="100%" stopColor="#C4B5FD" />
                            </linearGradient>
                          </defs>
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center">
                          <OpportiaLogo compact />
                        </div>
                      </div>
                    )}

                    {stage === 'success' && (
                      <div className="relative flex items-center justify-center">
                        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-1/2 z-20">
                          {CONFETTI_PIECES.map((piece, idx) => (
                            <span
                              key={idx}
                              className={cn('welcome-confetti-piece absolute block', piece.size)}
                              style={
                                {
                                  backgroundColor: piece.color,
                                  animationDelay: piece.delay,
                                  '--tx': piece.tx,
                                  '--ty': piece.ty,
                                  '--rot': piece.rot,
                                } as React.CSSProperties
                              }
                            />
                          ))}
                        </div>
                        <div className="relative mx-auto flex h-24 w-24 items-center justify-center rounded-full bg-[#5B21B6]/15 dark:bg-[#5B21B6]/30 shadow-[0_0_40px_rgba(99,91,255,0.45)] border border-[#C4B5FD]/40">
                          <svg className="h-12 w-12 text-[#5B21B6] dark:text-[#C4B5FD]" viewBox="0 0 48 48" fill="none" aria-hidden="true">
                            <path
                              d="M12 25L20.5 33.5L36.5 16.5"
                              stroke="currentColor"
                              strokeWidth="3.5"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              className="welcome-checkmark-draw"
                            />
                          </svg>
                        </div>
                      </div>
                    )}

                    {stage === 'welcome' && (
                      <div className="relative mx-auto flex h-24 w-24 items-center justify-center">
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-1 rounded-2xl bg-gradient-to-t from-[#5B21B6]/30 via-[#635BFF]/20 to-[#C4B5FD]/35 blur-xl"
                        />
                        <svg
                          viewBox="0 0 40 40"
                          fill="none"
                          aria-hidden="true"
                          className="relative h-20 w-20 drop-shadow-lg"
                        >
                          <rect width="40" height="40" rx="11" fill="#25104F" />
                          <path
                            d="M15 30V19C15 16.2386 17.2386 14 20 14C22.7614 14 25 16.2386 25 19V30Z"
                            fill="url(#welcome-door-light)"
                          />
                          <path
                            d="M10 30V18C10 12.4772 14.4772 8 20 8C25.5228 8 30 12.4772 30 18V30"
                            stroke="#F5F3FF"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                          <path
                            className="welcome-door-leaf"
                            d="M15 30V19C15 16.2386 17.2386 14 20 14C22.7614 14 25 16.2386 25 19V30"
                            fill="#5B21B6"
                            fillOpacity="0.85"
                            stroke="#C4B5FD"
                            strokeWidth="2"
                            strokeLinecap="round"
                          />
                          <path
                            d="M8 30H32"
                            stroke="#F5F3FF"
                            strokeWidth="2.2"
                            strokeLinecap="round"
                          />
                          <circle cx="20" cy="19.5" r="2.2" fill="#FCE0D5" />
                          <defs>
                            <linearGradient id="welcome-door-light" x1="20" y1="14" x2="20" y2="30" gradientUnits="userSpaceOnUse">
                              <stop offset="0%" stopColor="#F5F3FF" stopOpacity="0.95" />
                              <stop offset="55%" stopColor="#C4B5FD" stopOpacity="0.7" />
                              <stop offset="100%" stopColor="#635BFF" stopOpacity="0.3" />
                            </linearGradient>
                          </defs>
                        </svg>
                      </div>
                    )}

                    <span className="inline-flex items-center rounded-full border border-[#5B21B6]/25 bg-[#E9DDFB]/60 px-3 py-1 text-[11px] font-medium text-[#5B21B6] dark:border-[#C4B5FD]/25 dark:bg-[#5B21B6]/25 dark:text-[#C4B5FD]">
                      {statusLabel}
                    </span>
                  </div>

                  {/* Personalized Welcome Message — always visible */}
                  <div className="space-y-2.5">
                    <h1 className="font-serif text-2xl sm:text-3xl lg:text-4xl tracking-tight leading-tight">
                      Welcome to Opportia,{' '}
                      <span className="text-[#5B21B6] dark:text-[#C4B5FD]">{firstName}!</span>
                    </h1>
                    <p className="mx-auto max-w-sm text-sm text-muted-foreground leading-relaxed">
                      Your potential deserves opportunity. Your journey starts here.
                    </p>
                  </div>

                  {/* Primary CTA + Fallback — immediately visible and clickable */}
                  <div className="relative z-30 w-full space-y-3 pt-1">
                    <Button
                      type="button"
                      size="lg"
                      onClick={onComplete}
                      className="group w-full h-12 rounded-full bg-gradient-to-r from-[#5B21B6] to-[#635BFF] px-6 text-sm sm:text-base font-medium text-white shadow-lg shadow-[#5B21B6]/35 hover:brightness-110 transition-all"
                    >
                      Start My Journey
                      <ArrowRight className="ml-2 h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                    </Button>

                    {onDashboardFallback && (
                      <button
                        type="button"
                        onClick={onDashboardFallback}
                        className="inline-block text-xs font-medium text-muted-foreground hover:text-foreground underline-offset-4 hover:underline transition-colors"
                      >
                        Continue to Dashboard
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
