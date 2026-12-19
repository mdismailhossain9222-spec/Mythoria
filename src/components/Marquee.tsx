import { BrandLogo } from "@/components/BrandLogo";

const phrases = ["ICONIC FOR A REASON", "MADE FOR THE COLLECTION", "YOUR STORY STARTS HERE"] as const;

function MarqueeGroup({ duplicate = false }: { duplicate?: boolean }) {
  return <div className="signal-strip__group" aria-hidden={duplicate ? true : undefined}>
    <BrandLogo variant="emblem" tone="dark" className="signal-strip__logo" decorative />
    {phrases.map((phrase) => <span className="signal-strip__item" key={phrase}>
      <span>{phrase}</span><span className="signal-strip__diamond" aria-hidden="true" />
    </span>)}
  </div>;
}

export function Marquee() {
  return <div className="signal-strip" aria-label="MYTHORIA collection: iconic for a reason, made for the collection, your story starts here">
    <div className="signal-strip__track">
      <MarqueeGroup />
      <MarqueeGroup duplicate />
    </div>
  </div>;
}
