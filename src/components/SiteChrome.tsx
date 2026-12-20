"use client";

import Link from "next/link";
import { useEffect, useState, type KeyboardEvent } from "react";
import { contact, whatsappHref } from "@/config/store";
import { BrandLogo } from "@/components/BrandLogo";
import { ArrowUpRight, InstagramIcon, PhoneIcon, TikTokIcon, WhatsAppIcon } from "@/components/Icons";

const HAMBURGER = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="3" y1="12" x2="21" y2="12" /><line x1="3" y1="6" x2="21" y2="6" /><line x1="3" y1="18" x2="21" y2="18" /></svg>
);
const CLOSE = (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
);

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) { if (event.key === "Escape") setOpen(false); }
    document.addEventListener("keydown", onKey as unknown as EventListener);
    return () => document.removeEventListener("keydown", onKey as unknown as EventListener);
  }, [open]);
  return <header className="site-header">
    <div className="site-header__inner shell">
      <Link href="/" className="brand-link" aria-label="MYTHORIA — home"><BrandLogo className="header-logo" /></Link>
      <button type="button" className="nav-toggle" aria-expanded={open} aria-label="Main menu" onClick={() => setOpen((p) => !p)}>{open ? CLOSE : HAMBURGER}</button>
      <nav className={`header-nav ${open ? "header-nav--open" : ""}`} aria-label="Main navigation">
        <Link href="/#collection" onClick={() => setOpen(false)}>The collection</Link>
        <Link href="/#story" onClick={() => setOpen(false)}>Our world</Link>
        <Link href="/#faq" onClick={() => setOpen(false)}>FAQ</Link>
      </nav>
      <div className="header-nav--mobile--cta">
        <Link href="/order">ORDER NOW <svg width={16} height={16} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7}><path d="M5 19 19 5M7 5h12v12"/></svg></Link>
      </div>
    </div>
    <nav className="mobile-contact-nav" aria-label="Social and contact links">
      <div className="shell mobile-contact-nav__inner">
        <a href={contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="MYTHORIA on Instagram (opens in new tab)"><InstagramIcon size={19} /></a>
        <a href={contact.tiktok} target="_blank" rel="noopener noreferrer" aria-label="MYTHORIA on TikTok (opens in new tab)"><TikTokIcon size={19} /></a>
        <a className="mobile-contact-nav__phone" href={contact.phoneHref} aria-label={`Call MYTHORIA at ${contact.displayPhone}`}><PhoneIcon size={16} /><span>{contact.displayPhone}</span></a>
        <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" aria-label="Contact MYTHORIA on WhatsApp (opens in new tab)"><WhatsAppIcon size={20} /></a>
      </div>
    </nav>
  </header>;
}

export function SupportLinks({ heading = "NEED A HAND WITH YOUR ORDER?" }: { heading?: string }) {
  return <aside className="support-links" aria-label="Order support">
    <span className="support-links__heading">{heading}</span>
    <div className="support-links__actions">
      <a href={contact.phoneHref}><PhoneIcon size={18} /> CALL {contact.displayPhone}</a>
      <a href={whatsappHref()} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={19} /> HELP ON WHATSAPP <ArrowUpRight size={16} /></a>
    </div>
  </aside>;
}

export function SiteFooter() {
  return <footer className="site-footer" id="footer">
    <div className="shell">
      <div className="footer-top">
        <div className="footer-brand">
          <Link href="/" aria-label="MYTHORIA — home"><BrandLogo variant="stacked" className="footer-logo" /></Link>
          <p>For the stories that stay with you.</p>
        </div>
        <nav className="footer-nav" aria-label="Footer navigation">
          <span className="overline">EXPLORE</span>
          <Link href="/">Home</Link>
          <Link href="/#collection">The collection</Link>
          <Link href="/order">Build your order</Link>
          <Link href="/#faq">FAQ</Link>
        </nav>
        <div className="footer-aside">
          <span className="overline">GET IN TOUCH</span>
          <a className="footer-phone" href={contact.phoneHref}><PhoneIcon size={18} /> {contact.displayPhone}</a>
          <a className="footer-whatsapp" href={whatsappHref()} target="_blank" rel="noopener noreferrer"><WhatsAppIcon size={18} /> WHATSAPP US <ArrowUpRight size={15} /></a>
          <div className="footer-socials" aria-label="MYTHORIA social profiles">
            <a href={contact.instagram} target="_blank" rel="noopener noreferrer" aria-label="MYTHORIA on Instagram (opens in new tab)"><InstagramIcon size={21} /><span>INSTAGRAM</span></a>
            <a href={contact.tiktok} target="_blank" rel="noopener noreferrer" aria-label="MYTHORIA on TikTok (opens in new tab)"><TikTokIcon size={21} /><span>TIKTOK</span></a>
          </div>
        </div>
      </div>
      <div className="footer-bottom">
        <span>© {new Date().getFullYear()} MYTHORIA</span>
        <span className="footer-accepts"><span className="overline">WE ACCEPT</span><span className="chip chip--paper">bKash</span><span className="chip chip--paper">Nagad</span><span className="chip chip--paper">Cash on Delivery</span></span>
        <span>Manual wallet payment · pending verification</span>
        <a href="#top">Back to top ↑</a>
      </div>
    </div>
  </footer>;
}

export function HomeMobileBar() {
  return <div className="home-mobile-bar" aria-label="Quick order">
    <span className="home-mobile-bar__label">THE MASK<br />COLLECTION <span> / 001</span></span>
    <Link href="/order" className="home-mobile-bar__link">ORDER NOW <ArrowUpRight size={18} /></Link>
  </div>;
}
