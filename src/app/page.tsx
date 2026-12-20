import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { products, delivery, store, contact } from "@/config/store";
import { formatBdt } from "@/lib/order";
import { ArrowDown, ArrowRight, ArrowUpRight, CheckIcon } from "@/components/Icons";
import { BrandLogo } from "@/components/BrandLogo";
import { MaskArt } from "@/components/art";
import { Marquee } from "@/components/Marquee";
import { PriceBlock } from "@/components/PriceBlock";
import { Reveal } from "@/components/Reveal";
import { HomeMobileBar, SiteFooter, SiteHeader } from "@/components/SiteChrome";

export const metadata: Metadata = {
  title: { absolute: "MYTHORIA — Collect Your Universe | Premium Collectible Masks" },
  description: "Two icons. One collector's instinct. Explore MYTHORIA's Spider-Man and Doctor Doom masks, then build your order in a few simple steps.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "MYTHORIA — Collect Your Universe",
    description: "Spider-Man. Doctor Doom. Two masks for the stories you keep close.",
    url: "/",
    images: [{ url: "/assets/og/home.png", width: 1200, height: 630, alt: "MYTHORIA mask collection featuring two collectible masks" }],
  },
  twitter: { title: "MYTHORIA — Collect Your Universe", description: "Two icons. One collector's instinct.", images: ["/assets/og/home.png"] },
};

const faq = [
  { question: "Can I order both masks together?", answer: "Absolutely. Select either mask or both on the order page, then choose a quantity of up to five of each." },
  { question: "How much is delivery?", answer: `The displayed delivery fee is ${formatBdt(delivery.feeBdt)} for one order within Bangladesh. You'll see the complete total before submitting.` },
  { question: "Which payment methods can I choose?", answer: "bKash and Nagad only. Send the exact amount to the number shown on the payment page, then enter your sender number and transaction ID." },
  { question: "What happens after I submit?", answer: "You'll receive an order reference and a WhatsApp confirmation link. Your payment remains pending until the transfer is checked manually." },
];

export default function HomePage() {
  const structuredData = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: store.name,
        url: store.siteUrl,
        logo: `${store.siteUrl}/assets/brand/favicon.svg`,
        telephone: contact.phoneHref.replace("tel:", ""),
        sameAs: [contact.instagram, contact.tiktok],
      },
      {
        "@type": "WebSite",
        name: store.name,
        url: store.siteUrl,
        publisher: { "@type": "Organization", name: store.name },
        sameAs: [contact.instagram, contact.tiktok],
      },
      ...products.map((product) => ({
        "@type": "Product",
        name: product.name,
        description: product.description,
        image: `${store.siteUrl}${product.imageBase}-1080.webp`,
        sku: product.id,
        brand: { "@type": "Brand", name: store.name },
        offers: {
          "@type": "Offer",
          priceCurrency: "BDT",
          price: product.priceBdt,
          availability: `https://schema.org/${product.inStock ? "InStock" : "OutOfStock"}`,
          url: `${store.siteUrl}/order?product=${product.id}`,
        },
      })),
    ],
  };

  return <div className="home-page" id="top">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    <div className="announcement"><div className="shell announcement__inner"><span>MYTHORIA / ISSUE 001</span><span className="announcement__mobile">BANGLADESH</span><span className="announcement__desktop">THE MASK COLLECTION <span className="announcement__diamond" aria-hidden="true">◆</span> BANGLADESH</span></div></div>
    <SiteHeader />
    <main id="main">
      <section className="hero" aria-labelledby="hero-title">
        <div className="hero__copy">
          <div className="hero__copy-inner">
            <div className="eyebrow hero__eyebrow"><span className="diamond-mark" aria-hidden="true" /> COLLECT YOUR UNIVERSE. <span className="eyebrow-line" /> DROP 001</div>
            <h1 id="hero-title"><span className="hero__line">THE FACE</span><br /><span className="hero__line">OF A</span><br /><span className="hero__line"><span>LEGEND.</span></span></h1>
            <p className="hero__intro">Spider-Man. Doctor Doom.<br />Two icons. One collector&apos;s instinct.</p>
            <div className="hero__actions">
              <Link href="/order" className="button button--white">ORDER NOW <ArrowUpRight size={20} /></Link>
              <Link href="#collection" className="text-link text-link--light">EXPLORE THE DROP <ArrowDown size={17} /></Link>
            </div>
            <div className="hero__edition"><span>01 / SPIDER-MAN</span><span className="hero__edition-divider" /><span>02 / DOCTOR DOOM</span></div>
          </div>
        </div>
        <div className="hero__visual" aria-label="Spider-Man and Doctor Doom collectible mask artwork">
          <Image
            src="/spidey.jpg"
            alt="Spider-Man and Doctor Doom premium collectible masks"
            fill
            priority
            sizes="(max-width: 768px) 100vw, 55vw"
            style={{ objectFit: 'cover', objectPosition: 'center' }}
          />
          <div className="hero__seam" aria-hidden="true">
            <span className="hero__seam-line horizontal-seam"></span>
          </div>
        </div>
        <span className="hero__edge-text" aria-hidden="true">COLLECT YOUR UNIVERSE. — COLLECT YOUR UNIVERSE.</span>
      </section>

      <Marquee />

      <Reveal stagger={0}><section className="collection-section" id="collection" aria-labelledby="collection-title">
        <div className="shell">
          <div className="section-heading collection-heading"><div><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> 01 / THE COLLECTION</div><h2 id="collection-title">TWO ICONS.<br /><span>YOUR CALL.</span></h2></div><p>No extras. No noise. Just two unmistakable faces, waiting to become part of your world.</p></div>
          <div className="product-grid">
            {products.map((product) => <article key={product.id} className={`product-card product-card--${product.artDirection}`}>
              <div className="product-card__head"><span>{product.editionLabel}</span><span className="product-card__availability"><span className="availability-dot" /> {product.inStock ? "AVAILABLE" : "UNAVAILABLE"}</span></div>
              <Link href={`/product/${product.id}`} className="product-card__media-link" aria-label={`View ${product.name}`}><div className="product-card__visual"><div className="product-card__halo" aria-hidden="true" /><div className="product-card__art"><MaskArt product={product.id} view="front" /></div><span className="product-card__visual-index ghost-numeral" aria-hidden="true">{product.id === "spider-man-mask" ? "01" : "02"}</span></div><div className="product-card__content"><div className="product-card__title-row"><h3>{product.name}</h3><PriceBlock productId={product.id} priceBdt={product.priceBdt} compareAtPrice={product.compareAtPrice!} /></div><p>{product.description}</p></div></Link><Link href={`/order?product=${product.id}`} className="product-card__cta">ORDER THIS MASK <ArrowRight size={18} /></Link>
            </article>)}
          </div>
          <p className="collection-footnote"><span className="diamond-mark" aria-hidden="true" /> PRICES SHOWN IN BDT. DELIVERY AND YOUR COMPLETE TOTAL ARE VISIBLE BEFORE SUBMISSION.</p>
        </div>
      </section></Reveal>

      <Reveal stagger={80}><section className="story-section" id="story" aria-labelledby="story-title"><div className="shell story-layout">
        <div className="story-display"><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> 02 / THE FEELING</div><h2 id="story-title">FOR THE<br /><span>STORIES</span><br />THAT STAY.</h2><div className="story-display__rule" /><p>NOT FOR THE SIDELINES. NOT FOR THE ORDINARY.</p></div>
        <div className="story-content"><span className="story-content__asterisk" aria-hidden="true">✳</span><p className="story-content__lead">Some characters don&apos;t end when the screen goes dark.</p><p>They live on your shelf. In the details you notice. In the worlds you choose to keep close. That&apos;s the feeling behind MYTHORIA — collectible faces with character you can see from across the room.</p><div className="story-points"><div><span>01</span><strong>THE SILHOUETTE</strong><p>Designed to make an impression before you see the details.</p></div><div><span>02</span><strong>THE DETAILS</strong><p>From graphic web lines to the angles of an armored face.</p></div><div><span>03</span><strong>THE COLLECTION</strong><p>Choose your icon. Give it a place in your universe.</p></div></div></div>
      </div></section></Reveal>

      <Reveal stagger={160}><section className="steps-section" id="how-it-works" aria-labelledby="steps-title"><div className="shell"><div className="steps-heading"><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> 03 / THE PROCESS</div><h2 id="steps-title">SIMPLE BY<br /><span>DESIGN.</span></h2><p>A few good decisions between you and the collection.</p></div><div className="steps-grid"><div className="step"><span className="step__number">01</span><div className="step__line" /><h3>PICK YOUR ICON</h3><p>Choose Spider-Man, Doctor Doom, or make room for both.</p></div><div className="step"><span className="step__number">02</span><div className="step__line" /><h3>MAKE IT YOURS</h3><p>Set quantities and tell us where your order should go.</p></div><div className="step"><span className="step__number">03</span><div className="step__line" /><h3>SEE THE FULL PICTURE</h3><p>Review the complete total and submit your transfer for verification.</p></div></div><Link href="/order" className="text-link text-link--light steps-link">BUILD YOUR ORDER <ArrowRight size={19} /></Link></div></section></Reveal>

      <Reveal stagger={240}><section className="faq-section" id="faq" aria-labelledby="faq-title"><div className="shell faq-layout"><div className="faq-heading"><div className="eyebrow"><span className="diamond-mark" aria-hidden="true" /> 04 / GOOD TO KNOW</div><h2 id="faq-title">THE<br />DETAILS.</h2><p>Everything you need before making your move.</p></div><div className="faq-list">{faq.map((item, index) => <details key={item.question} className="faq-item"><summary><span className="faq-item__index">{String(index + 1).padStart(2, "0")}</span><span>{item.question}</span><span className="faq-item__plus" aria-hidden="true">+</span></summary><p>{item.answer}</p></details>)}</div></div></section></Reveal>

      <Reveal stagger={320}><section className="final-cta" aria-labelledby="final-title"><div className="shell final-cta__inner"><div><div className="eyebrow"><CheckIcon size={16} /> THE COLLECTION IS WAITING</div><h2 id="final-title">YOUR UNIVERSE<br /><span>STARTS HERE.</span></h2></div><Link href="/order" className="button button--white final-cta__button">ORDER NOW <ArrowUpRight size={22} /></Link></div><BrandLogo variant="emblem" className="final-cta__watermark" decorative /></section></Reveal>
    </main>
    <SiteFooter />
    <HomeMobileBar />
  </div>;
}
