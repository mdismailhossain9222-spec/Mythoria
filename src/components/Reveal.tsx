"use client";

import { useEffect, useState } from "react";

export function Reveal({ children, stagger = 0 }: { children: React.ReactNode; stagger?: number }) {
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("motion-ready");

    if (typeof window.IntersectionObserver === "undefined") {
      setShown(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        });
      },
      { threshold: 0.15, rootMargin: "0px 0px -8% 0px" }
    );

    io.observe(root);
    return () => io.disconnect();
  }, []);

  return (
    <div className={`rv ${shown ? "rv--shown" : ""}`} style={{ transitionDelay: `${stagger}ms` }}>
      {children}
    </div>
  );
}
