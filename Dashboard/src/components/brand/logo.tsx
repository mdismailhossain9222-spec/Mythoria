import { cn } from "@/lib/utils";

/** Octagonal web emblem with an abstract spider-mark. */
export function WebEmblem({ className, spider = true }: { className?: string; spider?: boolean }) {
  const rings = [0.32, 0.56, 0.8, 1];
  const n = 8;
  const pt = (r: number, i: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [50 + Math.cos(a) * 46 * r, 50 + Math.sin(a) * 46 * r] as const;
  };
  // sagging web threads between spokes
  const ring = (r: number) => {
    let d = "";
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pt(r, i);
      const [x2, y2] = pt(r, i + 1);
      const [cx, cy] = pt(r * 0.86, i + 0.5);
      d += `${i === 0 ? `M${x1.toFixed(2)},${y1.toFixed(2)}` : ""} Q${cx.toFixed(2)},${cy.toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)}`;
    }
    return d;
  };
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <g stroke="currentColor" fill="none" strokeWidth="2.2" strokeLinecap="round">
        {Array.from({ length: n }, (_, i) => {
          const [x, y] = pt(1, i);
          return <line key={i} x1="50" y1="50" x2={x} y2={y} opacity="0.85" />;
        })}
        {rings.map((r) => (
          <path key={r} d={ring(r)} opacity={0.5 + r * 0.5} />
        ))}
      </g>
      {spider && (
        <g fill="var(--accent)" stroke="var(--accent)" strokeLinecap="round" strokeLinejoin="round">
          <g strokeWidth="2.6" fill="none">
            <path d="M46 46 L36 34 L30 36" />
            <path d="M54 46 L64 34 L70 36" />
            <path d="M45 50 L32 46 L26 50" />
            <path d="M55 50 L68 46 L74 50" />
            <path d="M45 54 L33 60 L29 68" />
            <path d="M55 54 L67 60 L71 68" />
            <path d="M47 58 L40 70 L40 76" />
            <path d="M53 58 L60 70 L60 76" />
          </g>
          <path d="M50 40 L55 47 L50 62 L45 47 Z" />
          <circle cx="50" cy="40.5" r="3.6" />
        </g>
      )}
    </svg>
  );
}

/** MYTHORIA logotype — the "O" is a living web. */
export function Logo({ className, compact = false }: { className?: string; compact?: boolean }) {
  if (compact) {
    return (
      <span className={cn("relative inline-grid size-10 place-items-center", className)} aria-label="Mythoria">
        <span className="absolute inset-0 rotate-45 rounded-[6px] bg-accent/15 ring-1 ring-accent/40" />
        <WebEmblem className="relative size-8 text-web" />
      </span>
    );
  }
  return (
    <span className={cn("group inline-flex items-center gap-2.5 select-none", className)} aria-label="Mythoria Dashboard">
      <span className="relative grid size-10 shrink-0 place-items-center">
        <span className="absolute inset-0 rotate-45 rounded-[6px] bg-accent/15 ring-1 ring-accent/40 transition-transform duration-500 group-hover:rotate-[135deg]" />
        <WebEmblem className="relative size-8 text-web" />
      </span>
      <span className="flex flex-col leading-none">
        <span className="glitch flex items-center font-display text-[22px] tracking-[0.06em] text-web">
          MYTH
          <svg viewBox="0 0 100 100" className="mx-[1px] size-[19px] text-accent" aria-hidden>
            <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="13" />
            <g stroke="currentColor" strokeWidth="5" opacity="0.9">
              <line x1="50" y1="12" x2="50" y2="88" />
              <line x1="12" y1="50" x2="88" y2="50" />
              <line x1="23" y1="23" x2="77" y2="77" />
              <line x1="77" y1="23" x2="23" y2="77" />
            </g>
            <circle cx="50" cy="50" r="20" fill="none" stroke="currentColor" strokeWidth="5" />
          </svg>
          RIA
        </span>
        <span className="mt-1 font-mono text-[8.5px] tracking-[0.42em] text-muted">COMMAND · WEB</span>
      </span>
    </span>
  );
}
