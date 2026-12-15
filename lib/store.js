export const CATS = [
  "Oversized Tees","Shirts","Hoodies","Sweatshirts","Jeans","Cargos",
  "Jackets","Footwear","Accessories","Dresses","Tops","Ethnic","Bags","Kids"
];

export const SHIP = [
  ["Standard delivery, 4 to 6 days", 79],
  ["Express delivery, 1 to 2 days", 149],
  ["Same-day local, selected PIN codes", 199],
  ["Store pickup", 0]
];

const CAT_IMG = {
  "Oversized Tees": "collections/oversized-tees.jpg",
  "Shirts": "collections/shirts.jpg",
  "Hoodies": "collections/hoodies.jpg",
  "Sweatshirts": "collections/sweatshirts.jpg",
  "Jeans": "collections/jeans.jpg",
  "Cargos": "collections/cargos.jpg",
  "Jackets": "collections/jackets.jpg",
  "Footwear": "collections/footwear.jpg",
  "Accessories": "collections/accessories.jpg",
  "Dresses": "collections/dresses.jpg",
  "Tops": "collections/tops.jpg",
  "Ethnic": "collections/ethnic.jpg",
  "Bags": "collections/bags.jpg",
  "Kids": "collections/kids.jpg"
};

const PROD_IMG = {
  "Oversized Tees": "products/oversized-tees.jpg",
  "Shirts": "products/shirts.jpg",
  "Hoodies": "products/hoodies.jpg",
  "Sweatshirts": "products/sweatshirts.jpg",
  "Jeans": "products/jeans.jpg",
  "Cargos": "products/cargos.jpg",
  "Jackets": "products/jackets.jpg",
  "Footwear": "products/footwear.jpg",
  "Accessories": "products/accessories.jpg",
  "Dresses": "products/dresses.jpg"
};

const META = {
  "Oversized Tees": { fabric: "100% combed cotton, 240 GSM", desc: "Drop-shoulder boxy fit from last season's export surplus run." },
  "Shirts": { fabric: "100% cotton Oxford weave", desc: "Structured collar button-down from end-of-line production." },
  "Hoodies": { fabric: "Cotton-blend brushed fleece, 360 GSM", desc: "Heavyweight panelled fleece hoodie with double-lined hood." },
  "Jeans": { fabric: "100% rigid cotton denim, 13 oz", desc: "Relaxed wide-leg silhouette with contrast topstitching." },
  "Cargos": { fabric: "Cotton ripstop twill", desc: "Multi-pocket utility cargos with adjustable hems." },
  "Jackets": { fabric: "Water-repellent nylon shell, mesh lining", desc: "Colour-blocked zip blouson in limited surplus sizing." },
  "Footwear": { fabric: "Full-grain leather & suede upper, rubber cupsole", desc: "Low-top court sneaker from small-batch surplus stock." },
  "Accessories": { fabric: "100% cotton corduroy", desc: "Six-panel unstructured cap with metal buckle strap." },
  "Dresses": { fabric: "100% crisp cotton poplin", desc: "Wrap-front shirt dress with contrast tie waist belt." },
  "Tops": { fabric: "95% cotton, 5% elastane rib knit", desc: "Fitted everyday rib top in end-of-line colourway." },
  "Bags": { fabric: "Heavy 16 oz cotton canvas with leatherette trim", desc: "Structured daily carryall with zip closure." }
};

const defaultSizes = c => ["Accessories", "Bags"].includes(c) ? { Free: 5 } : c === "Footwear" ? { 7: 2, 8: 2, 9: 2 } : { S: 2, M: 2, L: 2, XL: 1 };

export const DEFAULT_ITEMS = [
  ["Boxy heavyweight tee", "Oversized Tees", 449, 999, "Men", true],
  ["Oxford shirt", "Shirts", 599, 1799, "Men", false],
  ["Fleece hoodie", "Hoodies", 999, 2499, "Unisex", true],
  ["Wide-leg jeans", "Jeans", 999, 2999, "Men", false],
  ["Six-pocket cargos", "Cargos", 899, 2199, "Men", false],
  ["Utility jacket", "Jackets", 1299, 3999, "Men", true],
  ["Canvas sneakers", "Footwear", 799, 1999, "Unisex", false],
  ["Cotton cap", "Accessories", 299, 799, "Unisex", false],
  ["Belted poplin shirt dress", "Dresses", 899, 2499, "Women", true],
  ["Ribbed knit crop top", "Tops", 449, 1199, "Women", true],
  ["Canvas structured tote", "Bags", 1199, 2999, "Women", false]
].map((a, i) => ({
  id: i + 1,
  name: a[0],
  cat: a[1],
  price: a[2],
  mrp: a[3],
  audience: a[4],
  drop: a[5],
  trend: false,
  sample: true,
  sizes: defaultSizes(a[1]),
  imgs: [PROD_IMG[a[1]], CAT_IMG[a[1]]].filter(Boolean),
  fabric: META[a[1]]?.fabric || "",
  desc: META[a[1]]?.desc || ""
}));

function redisConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}

export function storageKind() {
  return redisConfig() ? "upstash" : "memory";
}

function getMem() {
  if (!globalThis.__zinabarStore) {
    globalThis.__zinabarStore = {
      items: structuredClone(DEFAULT_ITEMS),
      orders: []
    };
  }
  return globalThis.__zinabarStore;
}

async function redisCmd(command) {
  const cfg = redisConfig();
  const res = await fetch(cfg.url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify(command)
  });
  if (!res.ok) throw new Error(`Storage error ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error);
  return data.result;
}

export async function getItems() {
  if (!redisConfig()) return getMem().items;
  const raw = await redisCmd(["GET", "zinabar:items"]);
  if (!raw) {
    const seed = structuredClone(DEFAULT_ITEMS);
    await redisCmd(["SET", "zinabar:items", JSON.stringify(seed)]);
    return seed;
  }
  return JSON.parse(raw);
}

export async function saveItems(items) {
  if (!redisConfig()) {
    getMem().items = items;
    return;
  }
  await redisCmd(["SET", "zinabar:items", JSON.stringify(items)]);
}

export async function getOrders() {
  if (!redisConfig()) return getMem().orders;
  const raw = await redisCmd(["GET", "zinabar:orders"]);
  return raw ? JSON.parse(raw) : [];
}

export async function saveOrders(orders) {
  if (!redisConfig()) {
    getMem().orders = orders;
    return;
  }
  await redisCmd(["SET", "zinabar:orders", JSON.stringify(orders)]);
}