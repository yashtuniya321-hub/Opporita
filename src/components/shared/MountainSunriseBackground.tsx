import { useCallback, useEffect, useRef } from 'react';
import { useMotionAllowed } from '@/components/fx/InteractiveFX';

/* ─── Foreground Ribbon Configuration ───────────────────────────────────── */
interface MSRibbonCfg {
  id: string;
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
  segments: number;
  baseY: number;
  amplitude: number;
  period: number;
  freq: number;
  phase: number;
  direction: 1 | -1;
  wobble: number;
}

const MS_RIBBONS: MSRibbonCfg[] = [
  // Ribbon 1: Deep translucent purple & violet wave
  {
    id: 'msb-ribbon-1',
    fill: 'url(#msb-grad-rib1)',
    stroke: 'rgba(196, 181, 253, 0.55)',
    strokeWidth: 1.4,
    opacity: 0.65,
    segments: 8,
    baseY: 185,
    amplitude: 45,
    period: 16,
    freq: 1.2,
    phase: 0.4,
    direction: 1,
    wobble: 16,
  },
  // Ribbon 2: Soft lavender & pastel peach wave
  {
    id: 'msb-ribbon-2',
    fill: 'url(#msb-grad-rib2)',
    stroke: 'rgba(252, 224, 213, 0.75)',
    strokeWidth: 1.5,
    opacity: 0.6,
    segments: 8,
    baseY: 220,
    amplitude: 40,
    period: 19,
    freq: 1.35,
    phase: 2.1,
    direction: -1,
    wobble: 14,
  },
  // Ribbon 3: Luminous mid-silk veil with bright border
  {
    id: 'msb-ribbon-3',
    fill: 'url(#msb-grad-rib3)',
    stroke: 'rgba(255, 255, 255, 0.85)',
    strokeWidth: 1.6,
    opacity: 0.55,
    segments: 9,
    baseY: 250,
    amplitude: 35,
    period: 22,
    freq: 1.15,
    phase: 1.5,
    direction: 1,
    wobble: 12,
  },
  // Ribbon 4: Warm ivory foreground ribbon with glowing edge
  {
    id: 'msb-ribbon-4',
    fill: 'url(#msb-grad-rib4)',
    stroke: 'rgba(255, 255, 255, 0.95)',
    strokeWidth: 1.8,
    opacity: 0.7,
    segments: 9,
    baseY: 280,
    amplitude: 28,
    period: 25,
    freq: 1.4,
    phase: 3.8,
    direction: -1,
    wobble: 10,
  },
];

/* ─── Catmull-Rom to Cubic Bézier Spline for Landscape Ribbons ──────────── */
function generateMSRibbonPath(cfg: MSRibbonCfg, t: number, viewW: number, viewH: number): string {
  const { segments, baseY, amplitude, period, freq, phase, direction, wobble } = cfg;
  const omega = (2 * Math.PI) / period;
  const pad = 120;
  const totalW = viewW + pad * 2;
  const stepX = totalW / segments;
  const startX = -pad;

  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const x = startX + i * stepX;
    const u = i / segments;

    const theta1 = u * freq * Math.PI * 2 + direction * t * omega + phase;
    const theta2 = u * (freq * 1.7) * Math.PI * 2 - direction * t * (omega * 0.65) + phase * 1.4;
    const drift = Math.cos(t * (omega * 0.3) + phase * 0.6) * (amplitude * 0.15);

    const y = baseY + Math.sin(theta1) * amplitude + Math.sin(theta2) * wobble + drift;
    pts.push({ x, y });
  }

  const pMinus1 = { x: 2 * pts[0].x - pts[1].x, y: 2 * pts[0].y - pts[1].y };
  const pPlus1 = {
    x: 2 * pts[pts.length - 1].x - pts[pts.length - 2].x,
    y: 2 * pts[pts.length - 1].y - pts[pts.length - 2].y,
  };
  const fullPts = [pMinus1, ...pts, pPlus1];

  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 1; i < fullPts.length - 2; i++) {
    const p0 = fullPts[i - 1];
    const p1 = fullPts[i];
    const p2 = fullPts[i + 1];
    const p3 = fullPts[i + 2];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C${cp1x.toFixed(1)},${cp1y.toFixed(1)} ${cp2x.toFixed(1)},${cp2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }

  const last = pts[pts.length - 1];
  const first = pts[0];
  d += ` L${last.x.toFixed(1)},${viewH + 60} L${first.x.toFixed(1)},${viewH + 60} Z`;

  return d;
}

export function MountainSunriseBackground({ compact = false }: { compact?: boolean }) {
  const motionAllowed = useMotionAllowed();
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const specularRefs = useRef<(SVGPathElement | null)[]>([]);
  const sunHaloRef = useRef<SVGCircleElement | null>(null);
  const midRidgeRef = useRef<SVGPathElement | null>(null);
  const mistRef = useRef<SVGPathElement | null>(null);
  const rafRef = useRef<number>(0);
  const startTimeRef = useRef<number>(0);
  const isVisibleRef = useRef(true);

  const setPathRef = useCallback((idx: number) => (el: SVGPathElement | null) => {
    pathRefs.current[idx] = el;
  }, []);

  const setSpecularRef = useCallback((idx: number) => (el: SVGPathElement | null) => {
    specularRefs.current[idx] = el;
  }, []);

  useEffect(() => {
    if (!motionAllowed) return;
    const container = containerRef.current;
    if (!container) return;

    const handleVisibility = () => {
      isVisibleRef.current = document.visibilityState === 'visible';
      if (isVisibleRef.current && !rafRef.current) {
        startTimeRef.current = 0;
        tick(performance.now());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisibleRef.current = entry.isIntersecting;
        if (entry.isIntersecting && !rafRef.current) {
          startTimeRef.current = 0;
          tick(performance.now());
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(container);

    const VIEW_W = 1440;
    const VIEW_H = 360;

    function tick(timestamp: number) {
      if (!isVisibleRef.current) {
        rafRef.current = 0;
        return;
      }

      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = (timestamp - startTimeRef.current) / 1000;

      // 1. Update 4 foreground silk ribbons
      for (let i = 0; i < MS_RIBBONS.length; i++) {
        const pathEl = pathRefs.current[i];
        if (pathEl) {
          const d = generateMSRibbonPath(MS_RIBBONS[i], elapsed, VIEW_W, VIEW_H);
          pathEl.setAttribute('d', d);
          const specEl = specularRefs.current[i];
          if (specEl) {
            specEl.setAttribute('d', d);
          }
        }
      }

      // 2. Sunrise glow breathing cycle (18-second subtle pulse)
      if (sunHaloRef.current) {
        const breathe = 0.82 + Math.sin(elapsed * ((2 * Math.PI) / 18)) * 0.16;
        sunHaloRef.current.setAttribute('opacity', breathe.toFixed(3));
      }

      // 3. Subtle atmospheric mist shift between mountain layers (24-second cycle)
      if (mistRef.current) {
        const mistShift = Math.sin(elapsed * ((2 * Math.PI) / 24)) * 12;
        mistRef.current.setAttribute('transform', `translate(${mistShift.toFixed(2)}, 0)`);
      }

      // 4. Subtle mountain depth parallax drift (30-second micro-shift)
      if (midRidgeRef.current) {
        const ridgeShiftY = Math.sin(elapsed * ((2 * Math.PI) / 30)) * 2;
        midRidgeRef.current.setAttribute('transform', `translate(0, ${ridgeShiftY.toFixed(2)})`);
      }

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      document.removeEventListener('visibilitychange', handleVisibility);
      observer.disconnect();
    };
  }, [motionAllowed]);

  const VIEW_W = 1440;
  const VIEW_H = 360;

  return (
    <div
      ref={containerRef}
      className="hero-forest-bg pointer-events-none absolute inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* ── Soft Ambient Sunrise Glow behind Mountains ── */}
      <div className="hero-soft-glow" />

      {/* ── Layered Mountain Silhouettes with Natural Contours ── */}
      <svg
        className="pointer-events-none absolute bottom-0 right-0 h-full w-full opacity-95 md:w-[82%] dark:opacity-85"
        viewBox="0 0 1200 360"
        preserveAspectRatio="xMaxYMax slice"
        fill="none"
      >
        <defs>
          {/* Sunrise Radial Glow */}
          <radialGradient id="msb-sun-radial" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FFFBEB" stopOpacity="0.98" />
            <stop offset="25%" stopColor="#FCE0D5" stopOpacity="0.75" />
            <stop offset="60%" stopColor="#E9DDFB" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#E9DDFB" stopOpacity="0" />
          </radialGradient>

          {/* Far Mountain Ridge Gradient */}
          <linearGradient id="msb-ridge-far" x1="15%" y1="0%" x2="95%" y2="100%">
            <stop offset="0%" stopColor="#E9DDFB" stopOpacity="0.65" />
            <stop offset="45%" stopColor="#C4B5FD" stopOpacity="0.5" />
            <stop offset="100%" stopColor="#5B21B6" stopOpacity="0.55" />
          </linearGradient>

          {/* Mid Mountain Ridge Gradient */}
          <linearGradient id="msb-ridge-mid" x1="25%" y1="10%" x2="90%" y2="100%">
            <stop offset="0%" stopColor="#7C3AED" stopOpacity="0.48" />
            <stop offset="55%" stopColor="#5B21B6" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#25104F" stopOpacity="0.78" />
          </linearGradient>

          {/* Near Foreground Ridge Gradient */}
          <linearGradient id="msb-ridge-near" x1="40%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#4C1D95" stopOpacity="0.62" />
            <stop offset="100%" stopColor="#25104F" stopOpacity="0.88" />
          </linearGradient>

          {/* Atmospheric Mist Gradient */}
          <linearGradient id="msb-mist" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FAF6F5" stopOpacity="0" />
            <stop offset="30%" stopColor="#FAF6F5" stopOpacity="0.3" />
            <stop offset="70%" stopColor="#FCE0D5" stopOpacity="0.25" />
            <stop offset="100%" stopColor="#FAF6F5" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* ── Sun & Breathing Halo ── */}
        <circle
          ref={sunHaloRef}
          cx="980"
          cy="92"
          r="150"
          fill="url(#msb-sun-radial)"
          opacity="0.88"
        />
        <circle cx="980" cy="92" r="22" fill="#FFFBEB" fillOpacity="0.95" />

        {/* ── Far Mountain Range (Organic Multipeak Silhouette) ── */}
        <path
          d="M240,360 C340,300 420,240 510,250 C580,258 640,210 700,225 C770,242 810,140 880,152 C940,162 980,118 1050,135 C1110,150 1150,130 1200,140 L1200,360 Z"
          fill="url(#msb-ridge-far)"
        />

        {/* ── Atmospheric Mist Band ── */}
        <path
          ref={mistRef}
          d="M320,270 C520,240 760,260 980,230 C1080,216 1160,235 1200,240 L1200,290 C1100,285 960,305 780,290 C580,275 420,300 320,270 Z"
          fill="url(#msb-mist)"
        />

        {/* ── Mid Mountain Ridge (Deep Purple Shaded Silhouette) ── */}
        <path
          ref={midRidgeRef}
          d="M360,360 C460,310 540,245 630,260 C710,274 760,195 830,210 C900,225 940,155 1020,175 C1080,190 1140,165 1200,180 L1200,360 Z"
          fill="url(#msb-ridge-mid)"
        />

        {/* ── Near Foreground Mountain Foothill Ridge ── */}
        <path
          d="M500,360 C620,315 720,260 820,278 C900,292 970,230 1060,245 C1130,256 1170,225 1200,235 L1200,360 Z"
          fill="url(#msb-ridge-near)"
        />
      </svg>

      {/* ── 4 Translucent Foreground Silk Ribbons ── */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1440 360"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          {/* Ribbon 1: Royal Indigo / Deep Midnight Purple */}
          <linearGradient id="msb-grad-rib1" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5B21B6" stopOpacity="0.18" />
            <stop offset="50%" stopColor="#7C3AED" stopOpacity="0.26" />
            <stop offset="100%" stopColor="#25104F" stopOpacity="0.2" />
          </linearGradient>

          {/* Ribbon 2: Soft Peach & Lavender */}
          <linearGradient id="msb-grad-rib2" x1="100%" y1="0%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#FCE0D5" stopOpacity="0.55" />
            <stop offset="48%" stopColor="#C4B5FD" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#E9DDFB" stopOpacity="0.52" />
          </linearGradient>

          {/* Ribbon 3: Luminous Mid-Silk Veil */}
          <linearGradient id="msb-grad-rib3" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E9DDFB" stopOpacity="0.6" />
            <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.48" />
            <stop offset="100%" stopColor="#FCE0D5" stopOpacity="0.5" />
          </linearGradient>

          {/* Ribbon 4: Warm Ivory Foreground Silk */}
          <linearGradient id="msb-grad-rib4" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FAF6F5" stopOpacity="0.75" />
            <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#E9DDFB" stopOpacity="0.65" />
          </linearGradient>

          {/* Traveling specular highlight edge gradient */}
          <linearGradient id="msb-edge-specular" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
            <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#FCE0D5" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {MS_RIBBONS.map((cfg, i) => {
          const initialD = generateMSRibbonPath(cfg, 0, VIEW_W, VIEW_H);
          return (
            <g key={cfg.id}>
              {/* Primary Ribbon Wave */}
              <path
                ref={setPathRef(i)}
                fill={cfg.fill}
                stroke={cfg.stroke}
                strokeWidth={cfg.strokeWidth}
                opacity={compact ? cfg.opacity * 0.85 : cfg.opacity}
                d={initialD}
              />
              {/* Specular Highlight Edge */}
              <path
                ref={setSpecularRef(i)}
                fill="none"
                stroke="url(#msb-edge-specular)"
                strokeWidth={Math.max(1, cfg.strokeWidth * 0.75)}
                opacity={0.65}
                d={initialD}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
