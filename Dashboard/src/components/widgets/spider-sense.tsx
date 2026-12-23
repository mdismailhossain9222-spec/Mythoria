"use client";

import { motion } from "framer-motion";
import { memo } from "react";

export interface SenseAxis {
  label: string;
  value: number; // 0..1
  display: string;
}

export const SpiderSense = memo(function SpiderSense({ axes, size = 300 }: { axes: SenseAxis[]; size?: number }) {
  const n = axes.length;
  const center = 150;
  const radius = 112;
  const pt = (r: number, i: number) => {
    const angle = (Math.PI * 2 * i) / n - Math.PI / 2;
    return [center + Math.cos(angle) * radius * r, center + Math.sin(angle) * radius * r] as const;
  };

  const ring = (r: number) => {
    let path = "";
    for (let i = 0; i < n; i++) {
      const [x1, y1] = pt(r, i);
      const [x2, y2] = pt(r, i + 1);
      const cx = center + Math.cos((Math.PI * 2 * i) / n - Math.PI / 2) * radius * 0.9;
      const cy = center + Math.sin((Math.PI * 2 * i) / n - Math.PI / 2) * radius * 0.9;
      path += `${i === 0 ? "M" : "L"}${x1},${y1} Q${cx},${cy} ${x2},${y2}`;
    }
    return path;
  };

  const poly = axes.map((axis, i) => {
    const [x, y] = pt(Math.max(0.08, Math.min(1, axis.value)), i);
    return `${x},${y}`;
  }).join(",");

  return (
    <svg
      viewBox="0 0 300 300"
      width={size}
      height={size}
      className="max-w-full overflow-visible"
      role="img"
      aria-label="Spider-Sense system radar"
    >
      <defs>
        <radialGradient id="sense-fill" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
          <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.12" />
        </radialGradient>
        <filter id="sense-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      {/* scanning sweep */}
      <g className="spin-slow" style={{ transformOrigin: "150px 150px" }}>
        <path
          d={`M150,150 L150,${radius - radius} A${radius},${radius} 0 0,1 ${
            150 + radius * Math.sin(Math.PI / 5)
          } ${150 - radius * Math.cos(Math.PI / 5)} Z`}
          fill="var(--accent-2)"
          opacity="0.09"
        />
      </g>

      <g fill="none" stroke="rgba(238,241,248,0.16)" strokeWidth="1">
        {[0.25, 0.5, 0.75, 1].map((r) => (
          <path key={r} d={ring(r)} />
        ))}
        {axes.map((_, i) => {
          const [x, y] = pt(1.06, i);
          return <line key={i} x1={center} y1={center} x2={x} y2={y} />;
        })}
      </g>

      <motion.polygon
        initial={false}
        animate={{ points: poly }}
        transition={{ type: "spring", stiffness: 70, damping: 14 }}
        fill="url(#sense-fill)"
        stroke="var(--accent)"
        strokeWidth="2"
        strokeLinejoin="round"
        filter="url(#sense-glow)"
      />

      {axes.map((axis, i) => {
        const [x, y] = pt(Math.max(0.08, Math.min(1, axis.value)), i);
        return (
          <motion.circle
            key={axis.label}
            initial={false}
            animate={{ cx: x, cy: y }}
            transition={{ type: "spring", stiffness: 70, damping: 14 }}
            fill="#fff"
            stroke="var(--accent)"
            strokeWidth="2"
          />
        );
      })}

      {axes.map((axis, i) => {
        const [x, y] = pt(1.3, i);
        return (
          <g key={axis.label} transform={`translate(${x},${y})`}>
            <text
              textAnchor="middle"
              y="-3"
              className="fill-[#8d92ab] font-mono"
              fontSize="8.5"
              letterSpacing="1.5"
            >
              {axis.label.toUpperCase()}
            </text>
            <text
              textAnchor="middle"
              y="10"
              className="fill-white font-display"
              fontSize="13"
              letterSpacing="0.5"
            >
              {axis.display}
            </text>
          </g>
        );
      })}

      <circle cx={center} cy={center} r="4" fill="var(--accent)" />
    </svg>
  );
});
