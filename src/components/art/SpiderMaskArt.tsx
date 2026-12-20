/**
 * Original inline SVG art for the Spider-Man Mask.
 * Pedestal-display illustration: crimson shell, cobalt side panels, white lenses
 * with dark rims, raised web geometry. Exports four views: front, three-quarter,
 * side, and a detail close-up. No external image dependencies.
 */
export type SpiderView = "front" | "three-quarter" | "side" | "detail";

const PALETTE = {
  shell: "#c8102e",
  shellDark: "#8f0b22",
  shellLight: "#e02442",
  cobalt: "#12306b",
  cobaltDeep: "#0b1d44",
  cobaltLight: "#1c3f86",
  lens: "#f4f6fb",
  lensRim: "#1a1f2b",
  web: "#f8f7f4",
  metal: "#8c93a6",
  shadow: "rgba(4, 13, 56, .38)",
  gloss: "rgba(255, 255, 255, .55)",
} as const;

function Base({ children, view, className }: { children: React.ReactNode; view: SpiderView; className?: string }) {
  const dims = view === "detail" ? { w: 400, h: 400 } : { w: 480, h: 480 };
  return (
    <svg
      viewBox={`0 0 ${dims.w} ${dims.h}`}
      width="100%"
      height="100%"
      className={className}
      role="img"
      aria-label={`Spider-Man mask ${view}`}
      aria-hidden={undefined}
      focusable="false"
    >
      {/* soft pedestal shadow */}
      <ellipse cx={dims.w / 2} cy={dims.h * 0.86} rx={dims.w * 0.34} ry={dims.w * 0.06} fill={PALETTE.shadow} />
      {/* pedestal disc */}
      <ellipse cx={dims.w / 2} cy={dims.h * 0.84} rx={dims.w * 0.36} ry={dims.w * 0.075} fill="#0c1d53" />
      <ellipse cx={dims.w / 2} cy={dims.h * 0.828} rx={dims.w * 0.34} ry={dims.w * 0.06} fill="#12306b" />
      {children}
      <svg width={0} height={0} aria-hidden="true">
        <defs>
          <linearGradient id={`spidey-gloss-${view}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={PALETTE.gloss} stopOpacity="0.9" />
            <stop offset="45%" stopColor={PALETTE.gloss} stopOpacity="0.15" />
            <stop offset="100%" stopColor={PALETTE.gloss} stopOpacity="0" />
          </linearGradient>
          <radialGradient id={`spidey-web-${view}`} cx="50%" cy="42%" r="62%">
            <stop offset="0%" stopColor={PALETTE.shellLight} stopOpacity="0.9" />
            <stop offset="100%" stopColor={PALETTE.shell} stopOpacity="1" />
          </radialGradient>
        </defs>
      </svg>
    </svg>
  );
}

export function SpiderMaskArt({ view = "front", className }: { view?: SpiderView; className?: string }) {
  if (view === "front") return <SpiderFront className={className} />;
  if (view === "three-quarter") return <SpiderThreeQuarter className={className} />;
  if (view === "side") return <SpiderSide className={className} />;
  return <SpiderDetail className={className} />;
}

function SpiderFront({ className }: { className?: string }) {
  return (
    <Base view="front" className={className}>
      <g transform="translate(240 210)">
        {/* main shell dome */}
        <path d="M0 -120 C70 -120 120 -60 120 10 C120 80 60 130 0 150 C-60 130 -120 80 -120 10 C-120 -60 -70 -120 0 -120 Z" fill={`url(#spidey-web-front)`} stroke={PALETTE.shellDark} strokeWidth="6" />
        {/* web lines raised geometry */}
        <g stroke={PALETTE.web} strokeWidth="5" fill="none" opacity="0.92">
          <path d="M0 -120 L0 140" />
          <path d="M-120 10 L120 10" />
          <path d="M-90 -45 L90 -45" />
          <path d="M-60 -100 L60 -100" />
          <path d="M-70 -80 L70 60" />
          <path d="M70 -80 L-70 60" />
          <path d="M-100 -30 L100 -30" />
          <path d="M-100 -70 L100 -70" />
        </g>
        {/* radial web spokes */}
        <g stroke={PALETTE.web} strokeWidth="4" fill="none" opacity="0.9">
          <path d="M0 -120 L-120 10" />
          <path d="M0 -120 L120 10" />
          <path d="M0 -120 L-60 130" />
          <path d="M0 -120 L60 130" />
        </g>
        {/* eyes */}
        <g>
          <ellipse cx="-48" cy="-18" rx="34" ry="26" fill={PALETTE.lens} stroke={PALETTE.lensRim} strokeWidth="8" />
          <ellipse cx="48" cy="-18" rx="34" ry="26" fill={PALETTE.lens} stroke={PALETTE.lensRim} strokeWidth="8" />
          <circle cx="-58" cy="-28" r="9" fill={PALETTE.lensRim} opacity="0.35" />
          <circle cx="38" cy="-28" r="9" fill={PALETTE.lensRim} opacity="0.35" />
        </g>
        {/* side panels (cobalt) */}
        <path d="M-120 10 C-140 60 -130 110 -110 130 L-70 140 C-90 110 -95 60 -95 10 Z" fill={PALETTE.cobalt} stroke={PALETTE.cobaltDeep} strokeWidth="4" />
        <path d="M120 10 C140 60 130 110 110 130 L70 140 C90 110 95 60 95 10 Z" fill={PALETTE.cobalt} stroke={PALETTE.cobaltDeep} strokeWidth="4" />
        {/* gloss sheen */}
        <path d="M-70 -100 C-20 -130 60 -110 90 -60" fill="none" stroke={`url(#spidey-gloss-front)`} strokeWidth="18" strokeLinecap="round" />
      </g>
    </Base>
  );
}

function SpiderThreeQuarter({ className }: { className?: string }) {
  return (
    <Base view="three-quarter" className={className}>
      <g transform="translate(240 215) rotate(-6)">
        <path d="M0 -120 C80 -120 140 -50 140 20 C140 90 70 140 0 160 C-70 140 -140 90 -140 20 C-140 -50 -80 -120 0 -120 Z" fill={`url(#spidey-web-3q)`} stroke={PALETTE.shellDark} strokeWidth="6" />
        <g stroke={PALETTE.web} strokeWidth="5" fill="none" opacity="0.92">
          <path d="M0 -120 L0 150" />
          <path d="M-140 20 L140 20" />
          <path d="M-110 -50 L110 -50" />
          <path d="M-80 -110 L80 -110" />
          <path d="M-120 -10 L120 -10" />
        </g>
        <g stroke={PALETTE.web} strokeWidth="4" fill="none" opacity="0.9">
          <path d="M0 -120 L-140 20" />
          <path d="M0 -120 L140 20" />
          <path d="M0 -120 L-90 145" />
          <path d="M0 -120 L90 145" />
        </g>
        {/* eye shape shifted for 3/4 */}
        <g>
          <ellipse cx="-52" cy="-10" rx="36" ry="28" fill={PALETTE.lens} stroke={PALETTE.lensRim} strokeWidth="9" />
          <ellipse cx="52" cy="-10" rx="34" ry="26" fill={PALETTE.lens} stroke={PALETTE.lensRim} strokeWidth="9" />
          <ellipse cx="-66" cy="-22" r="10" fill={PALETTE.lensRim} opacity="0.3" />
          <ellipse cx="38" cy="-22" r="9" fill={PALETTE.lensRim} opacity="0.3" />
        </g>
        {/* cobalt side panel visible on right */}
        <path d="M120 10 C150 60 145 115 120 140 L80 150 C100 115 100 60 95 20 Z" fill={PALETTE.cobaltLight} stroke={PALETTE.cobaltDeep} strokeWidth="4" />
        <path d="M-130 20 C-150 70 -140 120 -115 145 L-80 152 C-105 115 -110 65 -105 20 Z" fill={PALETTE.cobalt} stroke={PALETTE.cobaltDeep} strokeWidth="4" />
      </g>
    </Base>
  );
}

function SpiderSide({ className }: { className?: string }) {
  return (
    <Base view="side" className={className}>
      <g transform="translate(240 215)">
        <path d="M0 -120 C90 -120 150 -40 150 30 C150 110 80 155 0 170 C-80 155 -150 110 -150 30 C-150 -40 -90 -120 0 -120 Z" fill={`url(#spidey-web-side)`} stroke={PALETTE.shellDark} strokeWidth="6" />
        <g stroke={PALETTE.web} strokeWidth="5" fill="none" opacity="0.92">
          <path d="M0 -120 L0 160" />
          <path d="M-150 30 L150 30" />
          <path d="M-120 -60 L120 -60" />
          <path d="M-90 -110 L90 -110" />
        </g>
        {/* side profile eye */}
        <path d="M-70 -20 Q0 -70 70 -20 Q0 20 -70 -20 Z" fill={PALETTE.lens} stroke={PALETTE.lensRim} strokeWidth="9" />
        <ellipse cx="-30" cy="-25" rx="12" ry="14" fill={PALETTE.lensRim} opacity="0.35" />
        {/* cobalt edge */}
        <path d="M140 30 C160 80 150 130 120 155 L80 165 C100 125 105 75 100 30 Z" fill={PALETTE.cobalt} stroke={PALETTE.cobaltDeep} strokeWidth="4" />
      </g>
    </Base>
  );
}

function SpiderDetail({ className }: { className?: string }) {
  return (
    <Base view="detail" className={className}>
      <g transform="translate(200 215)">
        {/* close-up: lens and web texture */}
        <path d="M0 -140 C80 -140 140 -60 140 20 C140 100 70 150 0 165 C-70 150 -140 100 -140 20 C-140 -60 -80 -140 0 -140 Z" fill={PALETTE.shell} stroke={PALETTE.shellDark} strokeWidth="5" />
        <g stroke={PALETTE.web} strokeWidth="7" fill="none" opacity="0.95">
          <path d="M0 -140 L0 160" />
          <path d="M-140 20 L140 20" />
          <path d="M-110 -70 L110 -70" />
        </g>
        <g stroke={PALETTE.web} strokeWidth="6" fill="none" opacity="0.9">
          <path d="M0 -140 L-140 20" />
          <path d="M0 -140 L140 20" />
        </g>
        {/* macro lens */}
        <ellipse cx="0" cy="-30" rx="110" ry="95" fill={PALETTE.lens} stroke={PALETTE.lensRim} strokeWidth="14" />
        <ellipse cx="-30" cy="-60" rx="34" ry="26" fill={PALETTE.lensRim} opacity="0.3" />
        <ellipse cx="30" cy="-40" rx="24" ry="18" fill={PALETTE.lensRim} opacity="0.25" />
        <path d="M-80 -90 Q-30 -130 40 -100" fill="none" stroke={`url(#spidey-gloss-detail)`} strokeWidth="22" strokeLinecap="round" />
      </g>
    </Base>
  );
}