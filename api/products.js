import { getItems } from "../lib/store.js";

export async function GET() {
  try {
    const items = await getItems();
    return Response.json({ items }, { headers: { "Cache-Control": "no-store" } });
  } catch (err) {
    return Response.json({ error: "Failed to load catalog" }, { status: 500 });
  }
}