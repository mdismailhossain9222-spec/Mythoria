// The editable source of truth for MYTHORIA products, delivery, payments and contact.
export const store = {
  name: "MYTHORIA",
  tagline: "COLLECT YOUR UNIVERSE.",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "https://mythoria.example", // Set your real domain before launch.
  maxQuantityPerProduct: 5,
} as const;

export const products = [
  {
    id: "spider-man-mask",
    name: "Spider-Man Mask",
    priceBdt: 2999,
    compareAtPrice: 4999,
    inStock: true, // Verify inventory before accepting live orders.
    imageBase: "/assets/products/spider-man-mask",
    imageAlt: "Original red-and-cobalt web-patterned collectible mask with luminous white eye lenses",
    description: "A crimson-and-cobalt icon, reimagined with tactile web detailing and a striking silhouette.",
    shortDescription: "The webbed icon. An unmistakable presence.",
    editionLabel: "01 / THE HERO",
    artDirection: "spider",
  },
  {
    id: "doctor-doom-mask",
    name: "Doctor Doom Mask",
    priceBdt: 450,
    compareAtPrice: 1200,
    inStock: true, // Verify inventory before accepting live orders.
    imageBase: "/assets/products/doctor-doom-mask",
    imageAlt: "Original burnished silver armored collectible mask framed by a deep-blue hood",
    description: "A formidable burnished faceplate, framed by a deep hood and a commanding silhouette.",
    shortDescription: "The armored ruler. Presence without permission.",
    editionLabel: "02 / THE RULER",
    artDirection: "doom",
  },
] as const;

export type ProductId = (typeof products)[number]["id"];

// Product spec details (materials, finish, edition, COA, stand). These are
// display-only descriptors; prices and stock remain defined above.
export const productSpecs: Record<ProductId, { materials: string; finish: string; edition: string; coa: string; stand: string }> = {
  "spider-man-mask": {
    materials: "Composite resin shell over a printed faceplate",
    finish: "High-gloss lacquer with matte web detailing",
    edition: "Limited issue · individually numbered",
    coa: "Includes a signed certificate of authenticity",
    stand: "Displayed on a fitted acrylic pedestal",
  },
  "doctor-doom-mask": {
    materials: "Metal-look faceplate over a sculpted composite shell",
    finish: "Burnished silver with satin hood panels",
    edition: "Limited issue · individually numbered",
    coa: "Includes a signed certificate of authenticity",
    stand: "Displayed on a fitted acrylic pedestal",
  },
};

// Shipping and exchange terms, surfaced on product and checkout pages.
export const fulfillment = {
  shippingLabel: "Bangladesh-wide delivery",
  exchangeLabel: "30-day exchange for unused masks in original packaging",
  note: "Delivery is charged at the flat fee shown before submission. Return requests must be raised before the courier leaves the hub.",
} as const;

export const delivery = {
  id: "bangladesh-standard",
  label: "Bangladesh-wide delivery",
  feeBdt: 120, // PLACEHOLDER delivery fee: verify before launch.
  description: "One simple delivery option. The fee is shown before you submit your order.",
} as const;

export const contact = {
  instagram: "https://www.instagram.com/mythoria.bd/",
  tiktok: "https://www.tiktok.com/@mythoria.bd",
  whatsapp: "https://wa.me/8801862275534",
  phoneHref: "tel:+8801862275534",
  displayPhone: "01862275534",
  whatsappMessage: "Hello MYTHORIA, I want to know about my order.",
} as const;

export function whatsappHref(message: string = contact.whatsappMessage): string {
  return `${contact.whatsapp}?text=${encodeURIComponent(message)}`;
}

// Manual transfers are verified over WhatsApp. COD is paid to the courier
// on delivery. Both submission paths are PENDING until the owner checks them.
// A submitted payment is never automatically marked paid.
export const paymentMethods = [
  { id: "bkash", label: "bKash", description: "Send Money · manual verification", initials: "b", receiveNumber: "01862275534" },
  { id: "nagad", label: "Nagad", description: "Send Money · manual verification", initials: "N", receiveNumber: "01862275534" },
  { id: "cod", label: "Cash on Delivery", description: "Pay cash to the courier on delivery", initials: "C", receiveNumber: "" },
] as const;

export type PaymentMethodId = (typeof paymentMethods)[number]["id"];

export const districts = [
  "Bagerhat", "Bandarban", "Barguna", "Barishal", "Bhola", "Bogura",
  "Brahmanbaria", "Chandpur", "Chapainawabganj", "Chattogram", "Chuadanga",
  "Cox's Bazar", "Cumilla", "Dhaka", "Dinajpur", "Faridpur", "Feni",
  "Gaibandha", "Gazipur", "Gopalganj", "Habiganj", "Jamalpur", "Jashore",
  "Jhalokati", "Jhenaidah", "Joypurhat", "Khagrachhari", "Khulna",
  "Kishoreganj", "Kurigram", "Kushtia", "Lakshmipur", "Lalmonirhat",
  "Madaripur", "Magura", "Manikganj", "Meherpur", "Moulvibazar",
  "Munshiganj", "Mymensingh", "Naogaon", "Narail", "Narayanganj",
  "Narsingdi", "Natore", "Netrokona", "Nilphamari", "Noakhali", "Pabna",
  "Panchagarh", "Patuakhali", "Pirojpur", "Rajbari", "Rajshahi",
  "Rangamati", "Rangpur", "Satkhira", "Shariatpur", "Sherpur",
  "Sirajganj", "Sunamganj", "Sylhet", "Tangail", "Thakurgaon",
] as const;
