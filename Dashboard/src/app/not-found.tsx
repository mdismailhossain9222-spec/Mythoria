import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <div className="sfx rotate-[-6deg] text-6xl">WHOOPS!</div>
      <h1 className="masked-heading mt-6 font-display text-7xl tracking-wide">404</h1>
      <p className="mt-3 max-w-md text-sm text-muted">This page slipped into another dimension of the multiverse.</p>
      <Link href="/" className="mt-6 inline-flex h-10 items-center bg-accent px-5 text-sm font-semibold text-white shadow-[3px_3px_0_#000]">
        Swing back home
      </Link>
    </div>
  );
}
