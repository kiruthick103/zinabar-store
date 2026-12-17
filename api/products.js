import { getBanners, getCategories, getItems, getSettings } from "../lib/store.js";

export async function GET() {
  try {
    const [items, categories, banners, settings] = await Promise.all([
      getItems(),
      getCategories(),
      getBanners(),
      getSettings()
    ]);
    return Response.json(
      {
        items,
        cats: categories.cats,
        subcats: categories.subcats,
        hidden: categories.hidden || [],
        banners: banners.filter(b => b.active !== false),
        settings
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return Response.json({ error: "Failed to load catalog" }, { status: 500 });
  }
}