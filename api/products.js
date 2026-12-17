import { getBanners, getCategories, getItems, getSettings } from "../lib/store.js";

function escXml(s) {
  return String(s || "").replace(/[<>&'"]/g, c => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", "\"":"&quot;" }[c]));
}

export async function GET(request) {
  try {
    const sp = new URL(request.url).searchParams;
    const [items, categories, banners, settings] = await Promise.all([
      getItems({ publishedOnly: true }),
      getCategories(),
      getBanners(),
      getSettings()
    ]);

    if (sp.get("sitemap") === "1") {
      const origin = new URL(request.url).origin;
      const urls = [
        { loc: `${origin}/`, lastmod: new Date().toISOString().slice(0, 10) }
      ];
      const activeCats = [...new Set(items.map(p => p.cat))];
      for (const c of activeCats) {
        const slug = String(c).toLowerCase().trim().replace(/[^a-z0-9]+/g, "-");
        urls.push({ loc: `${origin}/shop/${slug}`, lastmod: new Date().toISOString().slice(0, 10) });
      }
      for (const p of items) {
        urls.push({ loc: `${origin}/product/${p.id}`, lastmod: new Date().toISOString().slice(0, 10) });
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
