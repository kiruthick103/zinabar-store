import { CATS, DEFAULT_ITEMS } from "../data/catalog.js";

export { CATS, DEFAULT_ITEMS };

export const SHIP = [
  ["Standard delivery, 4 to 6 days", 79],
  ["Express delivery, 1 to 2 days", 149],
  ["Same-day local, selected PIN codes", 199],
  ["Store pickup", 0]
];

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
      orders: [],
      subscribers: [],
      reviews: []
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
  const raw = await redisCmd(["GET", "zinabar:items_v2"]);
  if (!raw) {
    const seed = structuredClone(DEFAULT_ITEMS);
    await redisCmd(["SET", "zinabar:items_v2", JSON.stringify(seed)]);
    return seed;
  }
  return JSON.parse(raw);
}

export async function saveItems(items) {
  if (!redisConfig()) {
    getMem().items = items;
    return;
  }
  await redisCmd(["SET", "zinabar:items_v2", JSON.stringify(items)]);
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

export async function getSubscribers() {
  if (!redisConfig()) return getMem().subscribers;
  const raw = await redisCmd(["GET", "zinabar:subscribers"]);
  return raw ? JSON.parse(raw) : [];
}

export async function saveSubscribers(subs) {
  if (!redisConfig()) {
    getMem().subscribers = subs;
    return;
  }
  await redisCmd(["SET", "zinabar:subscribers", JSON.stringify(subs)]);
}
export async function getReviews() {
  if (!redisConfig()) return getMem().reviews;
  const raw = await redisCmd(["GET", "zinabar:reviews"]);
  return raw ? JSON.parse(raw) : [];
}

export async function saveReviews(reviews) {
  if (!redisConfig()) {
    getMem().reviews = reviews;
    return;
  }
  await redisCmd(["SET", "zinabar:reviews", JSON.stringify(reviews)]);
}