import { useCallback, useEffect, useRef } from 'react';
import { useMotionAllowed } from '@/components/fx/InteractiveFX';

/* ─── Ribbon Configuration ──────────────────────────────────────────────── */
interface RibbonCfg {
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
  anchor: 'top' | 'bottom';
  wobble: number;
  edgeHighlight?: string;
}

const RIBBONS: RibbonCfg[] = [
  // Ribbon 1: Upper-left corner cascading down-right (Soft Lavender -> Pastel Blue)
  {
    id: 'asb-ribbon-1',
    fill: 'url(#asb-grad-1)',
    stroke: 'rgba(233, 221, 251, 0.85)',
    strokeWidth: 1.5,
    opacity: 0.72,
    segments: 8,
    baseY: 95,
    amplitude: 90,
    period: 14,
    freq: 1.25,
    phase: 0.2,
    direction: 1,
    anchor: 'top',
    wobble: 28,
  },
  // Ribbon 2: Upper-right corner cascading down-left (Soft Peach -> Lavender)
  {
    id: 'asb-ribbon-2',
    fill: 'url(#asb-grad-2)',
    stroke: 'rgba(252, 224, 213, 0.9)',
    strokeWidth: 1.6,
    opacity: 0.68,
    segments: 8,
    baseY: 75,
    amplitude: 105,
    period: 18,
    freq: 1.15,
    phase: 2.1,
    direction: -1,
    anchor: 'top',
    wobble: 32,
  },
  // Ribbon 3: Lower sweeping wave (Pastel Blue -> Royal Indigo)
  {
    id: 'asb-ribbon-3',
    fill: 'url(#asb-grad-3)',
    stroke: 'rgba(201, 210, 255, 0.75)',
    strokeWidth: 1.5,
    opacity: 0.58,
    segments: 9,
    baseY: 610,
    amplitude: 85,
    period: 22,
    freq: 1.35,
    phase: 1.1,
    direction: 1,
    anchor: 'bottom',
    wobble: 24,
  },
  // Ribbon 4: Lower-right diagonal wave (Soft Lavender -> Soft Peach)
  {
    id: 'asb-ribbon-4',
    fill: 'url(#asb-grad-4)',
    stroke: 'rgba(255, 255, 255, 0.82)',
    strokeWidth: 1.6,
    opacity: 0.54,
    segments: 8,
    baseY: 670,
    amplitude: 75,
    period: 26,
    freq: 1.1,
    phase: 3.4,
    direction: -1,
    anchor: 'bottom',
    wobble: 22,
  },
  // Ribbon 5: Foreground delicate silk fold (Translucent White / Soft Lavender)
  {
    id: 'asb-ribbon-5',
    fill: 'url(#asb-grad-5)',
    stroke: 'rgba(255, 255, 255, 0.95)',
    strokeWidth: 1.8,
    opacity: 0.5,
    segments: 10,
    baseY: 720,
    amplitude: 60,
    period: 30,
    freq: 1.55,
    phase: 4.8,
    direction: 1,
    anchor: 'bottom',
    wobble: 18,
  },
];

/* ─── Catmull-Rom to Cubic Bézier Spline ─────────────────────────────────── */
function generateRibbonPath(cfg: RibbonCfg, t: number, viewW: number, viewH: number): string {
  const { segments, baseY, amplitude, period, freq, phase, direction, anchor, wobble } = cfg;
  const omega = (2 * Math.PI) / period;
  const pad = 160;
  const totalW = viewW + pad * 2;
  const stepX = totalW / segments;
  const startX = -pad;

  // 1. Calculate sample points along the wave
  const pts: Array<{ x: number; y: number }> = [];
  for (let i = 0; i <= segments; i++) {
    const x = startX + i * stepX;
    const u = i / segments;

    // Continuous travelling wave + organic harmonic wobbles
    const theta1 = u * freq * Math.PI * 2 + direction * t * omega + phase;
    const theta2 = u * (freq * 1.8) * Math.PI * 2 - direction * t * (omega * 0.7) + phase * 1.5;
    const drift = Math.cos(t * (omega * 0.35) + phase * 0.7) * (amplitude * 0.16);

    const y = baseY + Math.sin(theta1) * amplitude + Math.sin(theta2) * wobble + drift;
    pts.push({ x, y });
  }

  // 2. Synthesize virtual ghost points at boundaries for smooth Catmull-Rom tangents
  const pMinus1 = { x: 2 * pts[0].x - pts[1].x, y: 2 * pts[0].y - pts[1].y };
  const pPlus1 = {
    x: 2 * pts[pts.length - 1].x - pts[pts.length - 2].x,
    y: 2 * pts[pts.length - 1].y - pts[pts.length - 2].y,
  };
  const fullPts = [pMinus1, ...pts, pPlus1];

  // 3. Convert Catmull-Rom points to Cubic Bézier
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

  // 4. Close the path towards top or bottom boundary
  const last = pts[pts.length - 1];
  const first = pts[0];
  if (anchor === 'top') {
    d += ` L${last.x.toFixed(1)},-80 L${first.x.toFixed(1)},-80 Z`;
  } else {
    d += ` L${last.x.toFixed(1)},${viewH + 80} L${first.x.toFixed(1)},${viewH + 80} Z`;
  }

  return d;
}

export function AppleSilkBackground() {
  const motionAllowed = useMotionAllowed();
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRefs = useRef<(SVGPathElement | null)[]>([]);
  const specularRefs = useRef<(SVGPathElement | null)[]>([]);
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

    // Pause rendering when browser tab is inactive
    const handleVisibility = () => {
      isVisibleRef.current = document.visibilityState === 'visible';
      if (isVisibleRef.current && !rafRef.current) {
        startTimeRef.current = 0;
        tick(performance.now());
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    // Pause rendering when outside the viewport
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
    const VIEW_H = 800;

    function tick(timestamp: number) {
      if (!isVisibleRef.current) {
        rafRef.current = 0;
        return;
      }

      if (!startTimeRef.current) startTimeRef.current = timestamp;
      const elapsed = (timestamp - startTimeRef.current) / 1000;

      for (let i = 0; i < RIBBONS.length; i++) {
        const pathEl = pathRefs.current[i];
        if (pathEl) {
          const d = generateRibbonPath(RIBBONS[i], elapsed, VIEW_W, VIEW_H);
          pathEl.setAttribute('d', d);
          const specEl = specularRefs.current[i];
          if (specEl) {
            specEl.setAttribute('d', d);
          }
        }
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
  const VIEW_H = 800;

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#FAF8F5] dark:bg-[#0E0B1A]"
    >
      {/* ── Soft Ambient Glows (Apple Aurora Lighting) ── */}
      {/* Center soft glow behind headline */}
      <div
        className="silk-sheen pointer-events-none absolute left-1/2 top-1/2 h-[380px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-3xl dark:opacity-25"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(252, 224, 213, 0.5) 0%, rgba(233, 221, 251, 0.38) 45%, transparent 72%)',
        }}
      />
      {/* Top-right peach aurora */}
      <div
        className="silk-sheen-reverse pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full opacity-55 blur-3xl dark:opacity-20"
        style={{
          background:
            'radial-gradient(circle, rgba(252, 224, 213, 0.7) 0%, rgba(233, 221, 251, 0.3) 50%, transparent 75%)',
        }}
      />
      {/* Bottom-left pastel blue aurora */}
      <div
        className="silk-sheen pointer-events-none absolute -bottom-28 -left-28 h-[440px] w-[440px] rounded-full opacity-50 blur-3xl dark:opacity-20"
        style={{
          background:
            'radial-gradient(circle, rgba(201, 210, 255, 0.65) 0%, rgba(233, 221, 251, 0.28) 50%, transparent 75%)',
        }}
      />

      {/* ── 5 Overlapping Procedural SVG Silk Ribbons ── */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full"
        viewBox="0 0 1440 800"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
      >
        <defs>
          {/* Ribbon 1: Upper-left lavender -> pastel blue */}
          <linearGradient id="asb-grad-1" x1="0%" y1="0%" x2="100%" y2="85%">
            <stop offset="0%" stopColor="#E9DDFB" stopOpacity="0.75" />
            <stop offset="45%" stopColor="#C9D2FF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#FAF8F5" stopOpacity="0" />
          </linearGradient>

          {/* Ribbon 2: Upper-right soft peach -> soft lavender */}
          <linearGradient id="asb-grad-2" x1="100%" y1="0%" x2="15%" y2="90%">
            <stop offset="0%" stopColor="#FCE0D5" stopOpacity="0.7" />
            <stop offset="50%" stopColor="#E9DDFB" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#FAF8F5" stopOpacity="0" />
          </linearGradient>

          {/* Ribbon 3: Sweeping pastel blue -> royal indigo */}
          <linearGradient id="asb-grad-3" x1="0%" y1="100%" x2="100%" y2="25%">
            <stop offset="0%" stopColor="#C9D2FF" stopOpacity="0.62" />
            <stop offset="48%" stopColor="#635BFF" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#E9DDFB" stopOpacity="0.08" />
          </linearGradient>

          {/* Ribbon 4: Sweeping soft lavender -> soft peach */}
          <linearGradient id="asb-grad-4" x1="100%" y1="100%" x2="0%" y2="35%">
            <stop offset="0%" stopColor="#E9DDFB" stopOpacity="0.68" />
            <stop offset="52%" stopColor="#FCE0D5" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#FAF8F5" stopOpacity="0" />
          </linearGradient>

          {/* Ribbon 5: Foreground illuminated silk fold */}
          <linearGradient id="asb-grad-5" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
            <stop offset="45%" stopColor="#E9DDFB" stopOpacity="0.38" />
            <stop offset="100%" stopColor="#C9D2FF" stopOpacity="0.5" />
          </linearGradient>

          {/* Traveling specular highlight edge gradient */}
          <linearGradient id="asb-edge-specular" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.4" />
            <stop offset="35%" stopColor="#FFFFFF" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#E9DDFB" stopOpacity="0.6" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.4" />
          </linearGradient>
        </defs>

        {RIBBONS.map((cfg, i) => {
          const initialD = generateRibbonPath(cfg, 0, VIEW_W, VIEW_H);
          return (
            <g key={cfg.id}>
              {/* Primary Ribbon Body */}
              <path
                ref={setPathRef(i)}
                fill={cfg.fill}
                stroke={cfg.stroke}
                strokeWidth={cfg.strokeWidth}
                opacity={cfg.opacity}
                d={initialD}
              />
              {/* Illuminated Edge / Specular Sheen Layer */}
              <path
                ref={setSpecularRef(i)}
                fill="none"
                stroke="url(#asb-edge-specular)"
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
