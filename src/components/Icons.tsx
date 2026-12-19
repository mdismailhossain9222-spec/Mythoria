import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

function IconBase({ children, size = 20, ...props }: IconProps) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>{children}</svg>;
}

export function ArrowUpRight(props: IconProps) { return <IconBase {...props}><path d="M5 19 19 5M7 5h12v12" /></IconBase>; }
export function ArrowRight(props: IconProps) { return <IconBase {...props}><path d="M4 12h16m-6-6 6 6-6 6" /></IconBase>; }
export function ArrowLeft(props: IconProps) { return <IconBase {...props}><path d="M20 12H4m6-6-6 6 6 6" /></IconBase>; }
export function ArrowDown(props: IconProps) { return <IconBase {...props}><path d="M12 4v16m-6-6 6 6 6-6" /></IconBase>; }
export function PlusIcon(props: IconProps) { return <IconBase {...props}><path d="M12 5v14M5 12h14" /></IconBase>; }
export function MinusIcon(props: IconProps) { return <IconBase {...props}><path d="M5 12h14" /></IconBase>; }
export function CheckIcon(props: IconProps) { return <IconBase {...props}><path d="m5 12 4 4L19 6" /></IconBase>; }
export function LockIcon(props: IconProps) { return <IconBase {...props}><rect x="5" y="10" width="14" height="11" rx="1" /><path d="M8 10V7a4 4 0 0 1 8 0v3" /></IconBase>; }
export function BagIcon(props: IconProps) { return <IconBase {...props}><path d="M4 8h16l-1 13H5L4 8Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></IconBase>; }
export function MapPinIcon(props: IconProps) { return <IconBase {...props}><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></IconBase>; }
export function ChevronDown(props: IconProps) { return <IconBase {...props}><path d="m6 9 6 6 6-6" /></IconBase>; }
export function ShieldIcon(props: IconProps) { return <IconBase {...props}><path d="m12 2 9 4v6c0 5-3.5 8-9 10-5.5-2-9-5-9-10V6l9-4Z" /><path d="m9 12 2 2 4-4" /></IconBase>; }
export function InstagramIcon(props: IconProps) { return <IconBase {...props}><rect x="2.5" y="2.5" width="19" height="19" rx="5" /><circle cx="12" cy="12" r="4.1" /><circle cx="18" cy="6" r=".8" fill="currentColor" stroke="none" /></IconBase>; }
export function TikTokIcon(props: IconProps) { return <IconBase {...props}><path d="M13 3v12.5a4.5 4.5 0 1 1-4.5-4.5" /><path d="M13 3c.3 3.4 2.5 5.3 6 5.5v3.1c-2.6 0-4.6-.9-6-2.2" /></IconBase>; }
export function WhatsAppIcon(props: IconProps) { return <IconBase {...props}><path d="M20.5 11.8a8.5 8.5 0 0 1-12.6 7.5L3 21l1.7-4.8a8.5 8.5 0 1 1 15.8-4.4Z" /><path d="M8.8 8.2c-.6.2-1.1 1-1 1.8.3 2.7 3.6 6.1 6.4 6.4.7.1 1.6-.5 1.8-1.1l-2.1-1.1-1.1.8a7.5 7.5 0 0 1-3.6-3.6l.8-1.1-1.2-2.1Z" /></IconBase>; }
export function PhoneIcon(props: IconProps) { return <IconBase {...props}><path d="M4.3 3.5 8 3l2 4.3-2.1 1.7c1.4 2.8 3.5 4.9 6.3 6.3l1.7-2.1 4.3 2-.5 3.7c-.1.8-.7 1.5-1.5 1.6C9.1 20.5 3.5 14.9 2.7 5c.1-.8.7-1.4 1.6-1.5Z" /></IconBase>; }
export function CopyIcon(props: IconProps) { return <IconBase {...props}><rect x="8" y="8" width="12" height="12" rx="1" /><path d="M16 8V4a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v11a1 1 0 0 0 1 1h4" /></IconBase>; }
