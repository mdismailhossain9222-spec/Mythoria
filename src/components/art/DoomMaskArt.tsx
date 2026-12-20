/**
 * Original inline SVG art for the Doctor Doom Mask.
 * Pedestal-display illustration: noir-navy hood, burnished silver faceplate,
 * rivets, grated mouth, dark eye slots. Exports four views: front,
 * three-quarter, side, and a detail close-up.
 */
export type DoomView = "front" | "three-quarter" | "side" | "detail";

const PALETTE = {
  hood: "#0d1b3d",
  hoodDeep: "#070f24",
  hoodLight: "#1b2c5c",
  metal: "#b9c0ce",
  metalLight: "#d6dbe6",
  metalDark: "#6f7688",
  metalRim: "#3c4252",
  eye: "#0a0e18",
  eyeGlow: "#8fa6c8",
  shadow: "rgba(4, 13, 56, .4)",
  gloss: "rgba(255, 255, 255, .45)",
} as const;

function Base({ children, view, className }: { children: React.ReactNode; view: DoomView; className?: string }) {
  const dims = view === "detail" ? { w: 400, h: 400 } : { w: 480, h: 480 };
  return (
    <svg
      viewBox={`0 0 ${dims.w} ${dims.h}`}
      width="100%"
      height="100%"
      className={className}
      role="img"
      aria-label={`Doctor Doom mask ${view}`}
      aria-hidden={undefined}
      focusable="false"
    >
      <ellipse cx={dims.w / 2} cy={dims.h * 0.86} rx={dims.w * 0.34} ry={dims.w * 0.06} fill={PALETTE.shadow} />
      <ellipse cx={dims.w / 2} cy={dims.h * 0.84} rx={dims.w * 0.36} ry={dims.w * 0.075} fill="#0c1d53" />
      <ellipse cx={dims.w / 2} cy={dims.h * 0.828} rx={dims.w * 0.34} ry={dims.w * 0.06} fill="#12306b" />
      {children}
      <svg width={0} height={0} aria-hidden="true">
        <defs>
          <linearGradient id={`doom-gloss-${view}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PALETTE.gloss} stopOpacity="0.85" />
            <stop offset="45%" stopColor={PALETTE.gloss} stopOpacity="0.12" />
            <stop offset="100%" stopColor={PALETTE.gloss} stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`doom-metal-${view}`} cx="45%" cy="35%" r="70%">
            <stop offset="0%" stopColor={PALETTE.metalLight} />
            <stop offset="100%" stopColor={PALETTE.metal} />
          </radialGradient>
        </defs>
      </svg>
    </svg>
  );
}

export function DoomMaskArt({ view = "front", className }: { view?: DoomView; className?: string }) {
  if (view === "front") return <DoomFront className={className} />;
  if (view === "three-quarter") return <DoomThreeQuarter className={className} />;
  if (view === "side") return <DoomSide className={className} />;
  return <DoomDetail className={className} />;
}

function Rivets({ cx, cy, r, count = 8 }: { cx: number; cy: number; r: number; count?: number }) {
  // Round coordinates to a fixed precision so server and client renders match
  // exactly (avoids React hydration mismatches from floating-point variation).
  return <g fill={PALETTE.metalRim}>
    {Array.from({ length: count }).map((_, index) => {
      const angle = (index / count) * Math.PI * 2;
      const x = Number((cx + Math.cos(angle) * r).toFixed(3));
      const y = Number((cy + Math.sin(angle) * r).toFixed(3));
      return <circle key={index} cx={x} cy={y} r="4" />;
    })}
  </g>;
}

function DoomFront({ className }: { className?: string }) {
  return (
    <Base view="front" className={className}>
      <g transform="translate(240 215)">
        {/* hood dome */}
        <path d="M0 -130 C90 -130 150 -50 150 30 C150 120 80 170 0 190 C-80 170 -150 120 -150 30 C-150 -50 -90 -130 0 -130 Z" fill={`url(#doom-metal-front)`} stroke={PALETTE.metalDark} strokeWidth="6" />
        {/* hood (navy) outer ring */}
        <path d="M0 -130 C90 -130 150 -50 150 30 C150 120 80 170 0 190 C-80 170 -150 120 -150 30 C-150 -50 -90 -130 0 -130 Z" fill="none" stroke={PALETTE.hood} strokeWidth="26" opacity="0.9" />
        {/* faceplate (silver) inset */}
        <path d="M0 -40 C70 -40 110 10 110 70 C110 130 50 165 0 175 C-50 165 -110 130 -110 70 C-110 10 -70 -40 0 -40 Z" fill={`url(#doom-metal-front)`} stroke={PALETTE.metalRim} strokeWidth="5" />
        {/* grated mouth */}
        <g stroke={PALETTE.metalDark} strokeWidth="6" strokeLinecap="round">
          {Array.from({ length: 6 }).map((_, i) => <line key={i} x1="-60" y1={70 + i * 12} x2="60" y2={70 + i * 12} />)}
        </g>
        <path d="M-60 70 L60 70" stroke={PALETTE.metalRim} strokeWidth="7" />
        {/* dark eye slots */}
        <g fill={PALETTE.eye}>
          <path d="M-70 -10 Q-30 -55 10 -10 Q-30 20 -70 -10 Z" />
          <path d="M70 -10 Q30 -55 -10 -10 Q30 20 70 -10 Z" />
        </g>
        <circle cx="-30" cy="-28" r="5" fill={PALETTE.eyeGlow} opacity="0.7" />
        <circle cx="30" cy="-28" r="5" fill={PALETTE.eyeGlow} opacity="0.7" />
        {/* rivets around faceplate */}
        <Rivets cx={0} cy={-30} r={112} count={10} />
        {/* gloss sheen */}
        <path d="M-80 -90 Q-20 -140 80 -90" fill="none" stroke={`url(#doom-gloss-front)`} strokeWidth="20" strokeLinecap="round" />
      </g>
    </Base>
  );
}

function DoomThreeQuarter({ className }: { className?: string }) {
  return (
    <Base view="three-quarter" className={className}>
      <g transform="translate(240 220) rotate(-6)">
        <path d="M0 -130 C100 -130 165 -40 165 40 C165 130 90 185 0 200 C-90 185 -165 130 -165 40 C-165 -40 -100 -130 0 -130 Z" fill={`url(#doom-metal-3q)`} stroke={PALETTE.metalDark} strokeWidth="6" />
        <path d="M0 -130 C100 -130 165 -40 165 40 C165 130 90 185 0 200 C-90 185 -165 130 -165 40 C-165 -40 -100 -130 0 -130 Z" fill="none" stroke={PALETTE.hood} strokeWidth="26" opacity="0.9" />
        <path d="M0 -35 C80 -35 125 20 125 80 C125 140 55 175 0 185 C-55 175 -125 140 -125 80 C-125 20 -80 -35 0 -35 Z" fill={`url(#doom-metal-3q)`} stroke={PALETTE.metalRim} strokeWidth="5" />
        <g stroke={PALETTE.metalDark} strokeWidth="6" strokeLinecap="round">
          {Array.from({ length: 6 }).map((_, i) => <line key={i} x1="-65" y1={75 + i * 12} x2="65" y2={75 + i * 12} />)}
        </g>
        <path d="M-65 75 L65 75" stroke={PALETTE.metalRim} strokeWidth="7" />
        <g fill={PALETTE.eye}>
          <path d="M-75 -5 Q-35 -55 15 -5 Q-35 25 -75 -5 Z" />
          <path d="M75 -5 Q35 -55 -15 -5 Q35 25 75 -5 Z" />
        </g>
        <Rivets cx={0} cy={-30} r={128} count={12} />
        {/* visible cobalt edge on right */}
        <path d="M150 40 C180 100 165 165 135 195 L95 205 C120 160 128 95 120 40 Z" fill={PALETTE.hoodLight} stroke={PALETTE.metalDark} strokeWidth="4" />
      </g>
    </Base>
  );
}

function DoomSide({ className }: { className?: string }) {
  return (
    <Base view="side" className={className}>
      <g transform="translate(240 220)">
        <path d="M0 -130 C110 -130 180 -30 180 50 C180 145 100 200 0 215 C-100 200 -180 145 -180 50 C-180 -30 -110 -130 0 -130 Z" fill={`url(#doom-metal-side)`} stroke={PALETTE.metalDark} strokeWidth="6" />
        <path d="M0 -130 C110 -130 180 -30 180 50 C180 145 100 200 0 215 C-100 200 -180 145 -180 50 C-180 -30 -110 -130 0 -130 Z" fill="none" stroke={PALETTE.hood} strokeWidth="26" opacity="0.9" />
        <path d="M0 -30 C95 -30 145 35 145 95 C145 155 70 195 0 205 C-70 195 -145 155 -145 95 C-145 35 -95 -30 0 -30 Z" fill={`url(#doom-metal-side)`} stroke={PALETTE.metalRim} strokeWidth="5" />
        <g stroke={PALETTE.metalDark} strokeWidth="6" strokeLinecap="round">
          {Array.from({ length: 7 }).map((_, i) => <line key={i} x1="-80" y1={80 + i * 11} x2="80" y2={80 + i * 11} />)}
        </g>
        <path d="M-80 80 L80 80" stroke={PALETTE.metalRim} strokeWidth="7" />
        <path d="M-95 -15 Q0 -75 95 -15 Q0 25 -95 -15 Z" fill={PALETTE.eye} />
        <Rivets cx={0} cy={-30} r={145} count={14} />
      </g>
    </Base>
  );
}

function DoomDetail({ className }: { className?: string }) {
  return (
    <Base view="detail" className={className}>
      <g transform="translate(200 220)">
        <path d="M0 -150 C95 -150 160 -50 160 30 C160 120 80 180 0 195 C-80 180 -160 120 -160 30 C-160 -50 -95 -150 0 -150 Z" fill={PALETTE.metalLight} stroke={PALETTE.metalDark} strokeWidth="5" />
        <path d="M0 -150 C95 -150 160 -50 160 30 C160 120 80 180 0 195 C-80 180 -160 120 -160 30 C-160 -50 -95 -150 0 -150 Z" fill="none" stroke={PALETTE.hood} strokeWidth="30" opacity="0.9" />
        <path d="M0 -45 C85 -45 130 20 130 90 C130 150 65 190 0 200 C-65 190 -130 150 -130 90 C-130 20 -85 -45 0 -45 Z" fill={PALETTE.metal} stroke={PALETTE.metalRim} strokeWidth="5" />
        <g stroke={PALETTE.metalDark} strokeWidth="7" strokeLinecap="round">
          {Array.from({ length: 8 }).map((_, i) => <line key={i} x1="-85" y1={80 + i * 12} x2="85" y2={80 + i * 12} />)}
        </g>
        <path d="M-85 80 L85 80" stroke={PALETTE.metalRim} strokeWidth="8" />
        <path d="M-95 -20 Q0 -90 95 -20 Q0 35 -95 -20 Z" fill={PALETTE.eye} />
        <Rivets cx={0} cy={-40} r={140} count={16} />
        <path d="M-90 -110 Q-20 -165 80 -110" fill="none" stroke={`url(#doom-gloss-detail)`} strokeWidth="24" strokeLinecap="round" />
      </g>
    </Base>
  );
}