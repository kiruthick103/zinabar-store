import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const ROOTS = ["api", "lib", "shared", "src", "data", "scripts"];
const errors = [];
const warnings = [];

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

const files = ROOTS.flatMap(walk);
const jsFiles = files.filter(f => f.endsWith(".js") || f.endsWith(".mjs"));

// 1. JS syntax check
for (const f of jsFiles) {
  try {
    execFileSync(process.execPath, ["--check", f], { stdio: "pipe" });
  } catch (err) {
    errors.push(`Syntax error in ${f}: ${err.stderr?.toString() || err.message}`);
  }
}

// 2. App code quality checks (exclude scripts/ from console.log rule)
const appFiles = [...jsFiles.filter(f => !f.startsWith("scripts" + path.sep)), "zinabar-store.html"];
for (const f of appFiles) {
  const text = fs.readFileSync(f, "utf8");
  if (/\bconsole\.(log|warn|error)\s*\(/.test(text)) {
    errors.push(`Console statement found in ${f}`);
  }
  if (/\bhref=["']#["']/.test(text)) {
    errors.push(`Anchor-only href="#" found in ${f}`);
  }
  if (/<img\b(?![^>]*\balt=)[^>]*>/i.test(text)) {
    errors.push(`<img> missing alt attribute in ${f}`);
  }
  if (/eval\s*\(|new Function\s*\(/.test(text)) {
    errors.push(`Unsafe dynamic code execution in ${f}`);
  }
}

// 3. CSS checks: zero hardcoded hex colors outside theme.css
for (const cssFile of ["src/styles/store.css", "src/admin/admin.css"]) {
  const css = fs.readFileSync(cssFile, "utf8");
  const hexMatches = css.match(/#[0-9a-fA-F]{3,8}\b/g);
  if (hexMatches?.length) {
    errors.push(`Hardcoded hex color(s) (${hexMatches.join(", ")}) in ${cssFile}; move to src/styles/theme.css`);
  }
}

// 4. JSON checks
for (const jf of ["package.json", "vercel.json", "jsconfig.json"]) {
  try {
    JSON.parse(fs.readFileSync(jf, "utf8"));
  } catch (err) {
    errors.push(`Invalid JSON in ${jf}: ${err.message}`);
  }
}

if (warnings.length) {
  process.stdout.write("Warnings:\n" + warnings.map(w => `  - ${w}`).join("\n") + "\n");
}
if (errors.length) {
  process.stderr.write("Lint failed:\n" + errors.map(e => `  - ${e}`).join("\n") + "\n");
  process.exit(1);
}
process.stdout.write(`Lint passed (${jsFiles.length} JS files, 2 CSS files, 3 JSON configs, 0 errors, 0 warnings).\n`);
