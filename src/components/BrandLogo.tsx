/* eslint-disable @next/next/no-img-element -- The traced SVG logo is already a tiny optimized vector asset. */
type BrandLogoProps = {
  tone?: "light" | "dark";
  variant?: "horizontal" | "stacked" | "emblem";
  className?: string;
  decorative?: boolean;
};

const dimensions = {
  horizontal: { width: 875, height: 150 },
  stacked: { width: 720, height: 371 },
  emblem: { width: 200, height: 200 },
};

export function BrandLogo({ tone = "light", variant = "horizontal", className, decorative = false }: BrandLogoProps) {
  return <img
    src={`/assets/brand/${variant === "emblem" ? "emblem" : `logo-${variant}`}-${tone}.svg`}
    width={dimensions[variant].width}
    height={dimensions[variant].height}
    className={className}
    alt={decorative ? "" : variant === "stacked" ? "MYTHORIA — Collect Your Universe." : "MYTHORIA"}
    aria-hidden={decorative ? true : undefined}
    decoding="async"
  />;
}
