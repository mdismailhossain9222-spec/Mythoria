"use client";
import { animate } from "framer-motion";
import { memo, useEffect, useRef } from "react";

/** Counts from the previous value to the next at 60fps, writing directly to the DOM (no re-renders). */
export const AnimatedNumber = memo(function AnimatedNumber({ value, format, duration = 1.2, className }: { value: number; format: (n: number) => string; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const prev = useRef(0);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const reduced = document.documentElement.dataset.motion === "reduced" || window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      node.textContent = format(value);
      prev.current = value;
      return;
    }
    const controls = animate(prev.current, value, {
      duration: prev.current === 0 ? duration : 0.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        node.textContent = format(v);
      },
    });
    prev.current = value;
    return () => controls.stop();
  }, [value, format, duration]);
  return (
    <span ref={ref} className={className}>
      {format(0)}
    </span>
  );
});
