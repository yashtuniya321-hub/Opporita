import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, Share2, Sparkles, X } from 'lucide-react';
import { useApp } from '@/contexts/AppContext';
import { cn } from '@/lib/utils';

export function useMotionAllowed(): boolean {
  const { lowBandwidth } = useApp();
  const [prefersReduced, setPrefersReduced] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return !lowBandwidth && !prefersReduced;
}

/**
 * Smooth text-mask reveal for editorial headings.
 */
export function TextMaskReveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const motionAllowed = useMotionAllowed();
  if (!motionAllowed) {
    return <div className={className}>{children}</div>;
  }
  return (
    <div className={cn('overflow-hidden', className)}>
      <motion.div
        initial={{ y: '100%', opacity: 0 }}
        animate={{ y: '0%', opacity: 1 }}
        transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>
    </div>
  );
}

/**
 * Subtle 3D architectural card tilt without generic neon glows.
 */
export function TiltCard({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  const motionAllowed = useMotionAllowed();
  const cardRef = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, active: false });

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!motionAllowed || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - y) * 3.5,
      ry: (x - 0.5) * 3.5,
      active: true,
    });
  };

  const handleLeave = () => {
    setTilt({ rx: 0, ry: 0, active: false });
  };

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      onClick={onClick}
      style={
        motionAllowed
          ? {
              transform: `perspective(1000px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
              transition: tilt.active
                ? 'transform 0.1s ease-out'
                : 'transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : undefined
      }
      className={cn('editorial-card relative overflow-hidden', className)}
    >
      {children}
    </div>
  );
}

/**
 * Subtle magnetic interactive button wrapper.
 */
export function MagneticWrap({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const motionAllowed = useMotionAllowed();
  const ref = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState({ x: 0, y: 0 });

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!motionAllowed || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.12;
    const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.12;
    setOffset({ x: dx, y: dy });
  };

  const onLeave = () => setOffset({ x: 0, y: 0 });

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      style={
        motionAllowed
          ? {
              transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
              transition: 'transform 0.22s cubic-bezier(0.22, 1, 0.36, 1)',
            }
          : undefined
      }
      className={cn('inline-block', className)}
    >
      {children}
    </div>
  );
}

/**
 * Smooth animated number counter.
 */
export function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const motionAllowed = useMotionAllowed();
  const [display, setDisplay] = useState(motionAllowed ? 0 : value);

  useEffect(() => {
    if (!motionAllowed) {
      setDisplay(value);
      return;
    }
    const duration = 600;
    const startTime = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * value));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, motionAllowed]);

  return (
    <span>
      {display}
      {suffix}
    </span>
  );
}

/**
 * Animated SVG Progress Ring.
 */
export function ProgressRing({
  percent,
  size = 64,
  strokeWidth = 6,
  color = '#2563EB',
  label,
}: {
  percent: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{ transition: 'stroke-dashoffset 0.75s cubic-bezier(0.22, 1, 0.36, 1)' }}
        />
      </svg>
      <span className="absolute text-xs font-bold">{label ?? `${clamped}%`}</span>
    </div>
  );
}

/**
 * Refined milestone celebration dialog for Opportia.
 */
export function CelebrationOverlay({
  open,
  title,
  organization,
  stageLabel,
  onClose,
}: {
  open: boolean;
  title: string;
  organization: string;
  stageLabel: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleShareAchievement = async () => {
    const text = `Milestone reached on Opportia (opporita.com): ${stageLabel} — ${title} (${organization}). Opportunities without boundaries.`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#111111]/60 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Milestone celebration"
        >
          <motion.div
            initial={{ scale: 0.94, y: 12 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.96, y: 8 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            className="relative w-full max-w-md overflow-hidden rounded-2xl border border-border bg-card p-6 text-foreground shadow-elevated"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-[#2563EB]" />
            <button
              type="button"
              onClick={onClose}
              aria-label="Close celebration"
              className="absolute right-4 top-4 rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-col items-center text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-accent/15 text-accent">
                <Sparkles className="h-6 w-6" />
              </div>
              <div className="text-[11px] font-bold uppercase tracking-[0.18em] text-accent">
                Milestone Recorded · Opportia
              </div>
              <h2 className="mt-1.5 font-serif text-3xl text-foreground">{stageLabel}</h2>
              <p className="mt-1 text-sm font-semibold text-primary">{title}</p>
              <p className="text-xs text-muted-foreground">{organization}</p>

              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Your application progress has been recorded. Keep preparing for upcoming interviews and deadlines.
              </p>

              <div className="mt-5 flex w-full gap-2">
                <button
                  type="button"
                  onClick={handleShareAchievement}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-border bg-muted/50 px-3 py-2 text-xs font-semibold hover:bg-muted"
                >
                  {copied ? <CheckCircle2 className="h-4 w-4 text-accent" /> : <Share2 className="h-4 w-4" />}
                  {copied ? 'Copied Summary' : 'Share Milestone'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="flex-1 rounded-lg bg-[#111111] px-3 py-2 text-xs font-semibold text-[#F9F9F9] hover:bg-[#111111]/90"
                >
                  Continue
                </button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
