import { enforceRateLimit } from "../lib/auth.js";
import { withApiHandler } from "../lib/http.js";
import { getBanners, getCategories, getItems, getSettings } from "../lib/store.js";
import { escXml, slugify } from "../shared/format.js";

export const GET = withApiHandler(async request => {
  const rl = await enforceRateLimit(request, "products-read", 120, 60);
  if (rl) return rl;

  const sp = new URL(request.url).searchParams;
  const [items, categories, banners, settings] = await Promise.all([
    getItems({ publishedOnly: true, publicView: true }),
    getCategories(),
    getBanners(),
    getSettings()
  ]);

  if (sp.get("sitemap") === "1") {
    const origin = new URL(request.url).origin;
    const today = new Date().toISOString().slice(0, 10);
    const staticPaths = ["/", "/shop", "/about", "/contact", "/faq", "/track-order", "/shipping", "/returns", "/privacy", "/terms"];
    const urls = staticPaths.map(p => ({ loc: `${origin}${p}`, lastmod: today }));
    const activeCats = [...new Set(items.map(p => p.cat))];
    for (const c of activeCats) {
      urls.push({ loc: `${origin}/shop/${slugify(c)}`, lastmod: today });
    }
    for (const p of items) {
      urls.push({ loc: `${origin}/product/${p.id}`, lastmod: today });
    }
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${escXml(u.loc)}</loc><lastmod>${u.lastmod}</lastmod></url>`).join("\n")}
</urlset>`;
    return new Response(xml, {
      status: 200,
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-store" }
    });
  }

  return new Response(
    JSON.stringify({
      items,
      cats: categories.cats,
      subcats: categories.subcats,
      hidden: categories.hidden || [],
      banners: banners.filter(b => b.active !== false),
      settings
    }),
    {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "public, s-maxage=15, stale-while-revalidate=60"
      }
    }
  );
});
