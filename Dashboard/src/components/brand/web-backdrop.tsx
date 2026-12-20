import { memo } from "react";

/** Corner spider-web drawn procedurally. Pure SVG, zero runtime cost after mount. */
function buildWeb(size: number, spokes: number, rings: number) {
  const lines: string[] = [];
  const angle = (i: number) => (Math.PI / 2) * (i / (spokes - 1));
  for (let i = 0; i < spokes; i++) {
    const a = angle(i);
    lines.push(`M0,0 L${(Math.cos(a) * size).toFixed(1)},${(Math.sin(a) * size).toFixed(1)}`);
  }
  for (let r = 1; r <= rings; r++) {
    const rad = (size / rings) * r * (0.92 + (r % 2) * 0.05);
    let d = "";
    for (let i = 0; i < spokes - 1; i++) {
      const a1 = angle(i);
      const a2 = angle(i + 1);
      const am = (a1 + a2) / 2;
      const x1 = Math.cos(a1) * rad;
      const y1 = Math.sin(a1) * rad;
      const x2 = Math.cos(a2) * rad;
      const y2 = Math.sin(a2) * rad;
      const cx = Math.cos(am) * rad * 0.88;
      const cy = Math.sin(am) * rad * 0.88;
      d += `${i === 0 ? `M${x1.toFixed(1)},${y1.toFixed(1)}` : ""} Q${cx.toFixed(1)},${cy.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`;
    }
    lines.push(d);
  }
  return lines;
}

const WEB = buildWeb(620, 9, 11);

export const WebBackdrop = memo(function WebBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      <svg className="absolute -right-2 -top-2 h-[620px] w-[620px] -scale-x-100 text-web opacity-[0.06]" viewBox="0 0 620 620">
        <g fill="none" stroke="currentColor" strokeWidth="1">
          {WEB.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
      <svg className="absolute -bottom-2 -left-2 h-[460px] w-[460px] -scale-y-100 text-accent opacity-[0.07]" viewBox="0 0 620 620">
        <g fill="none" stroke="currentColor" strokeWidth="1.3">
          {WEB.map((d, i) => (
            <path key={i} d={d} />
          ))}
        </g>
      </svg>
    </div>
  );
});
