/**
 * Shared category taxonomy, shipping options, and default store settings.
 */

export const CATS = [
  "Oversized Tees", "Shirts", "Hoodies", "Sweatshirts", "Jeans", "Baggy Jeans", "Denim Jeans", "Bootcut", "Cargos",
  "Jackets", "Footwear", "Accessories", "Dresses", "Tops", "Ethnic", "Bags", "Kids"
];

export const SUBCATS = {
  "Oversized Tees": ["Plain", "Graphic", "Ringer", "Waffle Knit"],
  "Shirts": ["Flannel", "Oxford", "Checked", "Linen"],
  "Hoodies": ["Zipper", "Pullover", "Cropped"],
  "Sweatshirts": ["Crewneck", "Printed"],
  "Jeans": ["Baggy", "Wide Leg", "Straight", "Bootcut"],
  "Baggy Jeans": ["Washed", "Raw", "Distressed", "Wide Leg"],
  "Denim Jeans": ["Straight", "Slim", "Relaxed", "Washed"],
  "Bootcut": ["Dark Wash", "Light Wash", "Black", "Vintage"],
  "Cargos": ["Cargo Pants", "Cargo Shorts", "Joggers"],
  "Jackets": ["Bomber", "Denim", "Puffer", "Varsity"],
  "Footwear": ["Sneakers", "Slides", "Boots"],
  "Accessories": ["Caps", "Belts", "Jewellery", "Wallets"],
  "Dresses": ["Casual", "Party", "Shirt Dress"],
  "Tops": ["Crop", "Tank", "Blouse"],
  "Ethnic": ["Kurta", "Co-ord Set"],
  "Bags": ["Backpack", "Tote", "Sling"],
  "Kids": ["Boys", "Girls"]
};

export const CAT_IMG = {
  "Oversized Tees": "collections/oversized-tees-v2.jpg",
  "Shirts": "collections/shirts-v2.jpg",
  "Hoodies": "collections/hoodies-v2.jpg",
  "Sweatshirts": "collections/sweatshirts-v2.jpg",
  "Jeans": "collections/jeans-v2.jpg",
  "Baggy Jeans": "collections/baggy-jeans-v2.jpg",
  "Denim Jeans": "collections/jeans-v2.jpg",
  "Bootcut": "collections/bootcut-v2.jpg",
  "Cargos": "collections/cargos-v2.jpg",
  "Jackets": "collections/jackets-v2.jpg",
  "Footwear": "collections/footwear-v2.jpg",
  "Accessories": "collections/accessories-v2.jpg",
  "Dresses": "collections/dresses-v2.jpg",
  "Tops": "collections/tops-v2.jpg",
  "Ethnic": "collections/ethnic-v2.jpg",
  "Bags": "collections/bags-v2.jpg",
  "Kids": "collections/kids-v2.jpg"
};

export const DEFAULT_INTRO = {
  enabled: true,
  headline: "Zinabar",
  subline: "Last season's best. At surplus prices.",
  ctaLabel: "Enter the store",
  skipLabel: "Skip to shop",
  manifesto1: "Why leave well-made clothes in a warehouse?",
  manifesto2: "We curate surplus streetwear in India — real pieces, priced honestly, never wasted.",
  lookbook: [
    { image: "/collections/lookbook-1.jpg", caption: "Tech utility & cargos", link: "/shop/cargos" },
    { image: "/collections/lookbook-2.jpg", caption: "Vintage denim & layers", link: "/shop/baggy-jeans" },
    { image: "/collections/lookbook-3.jpg", caption: "Overshirts & everyday denim", link: "/shop/shirts" },
    { image: "/collections/lookbook-4.jpg", caption: "Workwear jackets", link: "/shop/jackets" },
    { image: "/collections/lookbook-5.jpg", caption: "Heavyweight hoodies", link: "/shop/hoodies" }
  ],
  dropTitle: "First word on the next drop",
  dropCopy: "Small-batch surplus arrives quietly. Leave your email for drop alerts — no spam, ever."
};

export const DEFAULT_SETTINGS = {
  storeName: "ZINABAR",
  tagline: "Last season's best. At surplus prices.",
  supportEmail: "",
  supportPhone: "",
  businessAddress: "",
  gstin: "",
  instagramUrl: "",
  xUrl: "",
  youtubeUrl: "",
  standardShipFee: 79,
  expressShipFee: 149,
  sameDayShipFee: 199,
  pickupFee: 0,
  freeShipMin: 1999,
  returnWindowDays: 7,
  codEnabled: true,
  monthlyRevenueGoal: null,
  announcements: [],
  intro: DEFAULT_INTRO
};

export function shipOptionsFromSettings(settings = {}) {
  const fee = (val, fallback) =>
    Number.isFinite(Number(val)) ? Math.max(0, Math.round(Number(val))) : fallback;
  return [
    ["Standard delivery, 4 to 6 days", fee(settings.standardShipFee, 79)],
    ["Express delivery, 1 to 2 days", fee(settings.expressShipFee, 149)],
    ["Same-day local, selected PIN codes", fee(settings.sameDayShipFee, 199)],
    ["Store pickup", fee(settings.pickupFee, 0)]
  ];
}
