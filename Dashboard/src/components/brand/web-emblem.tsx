import { cn } from "@/lib/utils";

/** Octagonal web emblem with an abstract spider-mark. */
export function WebEmblem({ className, spider = true }: { className?: string; spider?: boolean }) {
  const rings = [0.32, 0.56, 0.8, 1];
  const n = 8;
  const pt = (r: number, i: number) => {
    const a = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [50 + Math.cos(a) * 46 * r, 50 + Math.sin(a) * 46 * r] as const;
  };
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
