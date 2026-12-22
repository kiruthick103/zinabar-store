import fs from "node:fs";
import path from "node:path";
import { CAT_IMG } from "../shared/catalog-meta.js";

const errors = [];

// 1. Verify required entry files exist
const requiredFiles = [
  "intro.html",
  "zinabar-store.html",
  "robots.txt",
  "vercel.json",
  ".env.example",
  "assets/fonts.css",
  "assets/css/modern.css",
  "assets/css/modern-admin.css",
  "assets/js/ui-init.js",
  "assets/js/ui-mode.js",
  "assets/js/ui-charts.js",
  "assets/js/ui-admin.js",
  "src/styles/theme.css",
  "src/styles/store.css",
  "src/styles/intro.css",
  "src/intro-redirect.js",
  "src/intro.js",
  "src/app.js",
  "src/admin/admin.css",
  "src/admin/login.js",
  "src/admin/main.js",
  "api/cron/prune-events.js"
];
for (const f of requiredFiles) {
  if (!fs.existsSync(f)) errors.push(`Missing required file: ${f}`);
}

// 2. Verify category & hero images exist
for (const [cat, rel] of Object.entries(CAT_IMG)) {
  if (!fs.existsSync(rel)) errors.push(`Missing category image for ${cat}: ${rel}`);
}
if (!fs.existsSync("collections/hero.jpg")) errors.push("Missing hero image: collections/hero.jpg");

// 3. Verify font files referenced in assets/fonts.css exist under assets/fonts/
const fontsCss = fs.readFileSync("assets/fonts.css", "utf8");
for (const m of fontsCss.matchAll(/url\(["']?(\/fonts\/[^)"']+)["']?\)/g)) {
  const mapped = path.join("assets", m[1].slice(1));
  if (!fs.existsSync(mapped)) errors.push(`Missing font file referenced in fonts.css: ${mapped}`);
}

// 4. Verify local stylesheet & module script refs in zinabar-store.html
const html = fs.readFileSync("zinabar-store.html", "utf8");
for (const m of html.matchAll(/(?:href|src)=["'](\/src\/[^"']+)["']/g)) {
  const localPath = m[1].slice(1);
  if (!fs.existsSync(localPath)) errors.push(`Missing asset referenced in zinabar-store.html: ${localPath}`);
}

// 5. Verify vercel.json rewrite destinations exist
const vercel = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
for (const rw of vercel.rewrites || []) {
  const dest = String(rw.destination || "").split("?")[0];
  if (dest.startsWith("/api/")) {
    const jsPath = dest.slice(1) + ".js";
    if (!fs.existsSync(jsPath)) errors.push(`Missing rewrite API target: ${jsPath}`);
  } else if (dest === "/zinabar-store.html" && !fs.existsSync("zinabar-store.html")) {
    errors.push("Missing rewrite HTML target: zinabar-store.html");
  }
}

if (errors.length) {
  process.stderr.write("Production build check failed:\n" + errors.map(e => `  - ${e}`).join("\n") + "\n");
  process.exit(1);
}

// 6. Populate public/ output directory with strictly public static assets (excluding api/, lib/, supabase/, backup/, scripts/)
fs.rmSync("public", { recursive: true, force: true });
fs.mkdirSync("public", { recursive: true });
for (const file of ["intro.html", "zinabar-store.html", "robots.txt"]) {
  fs.copyFileSync(file, path.join("public", file));
}
for (const dir of ["assets", "collections", "data", "shared", "src"]) {
  fs.cpSync(dir, path.join("public", dir), { recursive: true });
}
if (fs.existsSync("assets/css")) fs.cpSync("assets/css", path.join("public", "css"), { recursive: true });
if (fs.existsSync("assets/js")) fs.cpSync("assets/js", path.join("public", "js"), { recursive: true });
if (fs.existsSync("assets/brand")) {
  fs.cpSync("assets/brand", path.join("public", "brand"), { recursive: true });
  for (const rootAsset of ["favicon.ico", "apple-touch-icon.png", "site.webmanifest"]) {
    const srcPath = path.join("assets/brand", rootAsset);
    if (fs.existsSync(srcPath)) fs.copyFileSync(srcPath, path.join("public", rootAsset));
  }
}

fs.mkdirSync("dist", { recursive: true });
const manifest = {
  builtAt: new Date().toISOString(),
  outputDir: "public",
  entryHtml: "zinabar-store.html",
  rewritesCount: (vercel.rewrites || []).length,
  headersCount: (vercel.headers || []).length,
  cronsCount: (vercel.crons || []).length
};
fs.writeFileSync("dist/build-manifest.json", JSON.stringify(manifest, null, 2));
process.stdout.write(`Production build verified (${manifest.rewritesCount} rewrites, ${manifest.headersCount} header rules, ${manifest.cronsCount} cron job).\n`);
