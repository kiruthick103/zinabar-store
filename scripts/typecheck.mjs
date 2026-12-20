import fs from "node:fs";
import path from "node:path";

const ROOTS = ["api", "lib", "shared", "src", "data"];
const errors = [];

function walk(dir) {
  const out = [];
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) out.push(...walk(p));
    else if (p.endsWith(".js")) out.push(p);
  }
  return out;
}

const files = ROOTS.flatMap(walk);
const exportsByFile = new Map();

function collectExports(file) {
  const text = fs.readFileSync(file, "utf8");
  const ex = new Set();
  for (const m of text.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+([A-Za-z_$][\w$]*)/g)) {
    ex.add(m[1]);
  }
  for (const m of text.matchAll(/export\s*\{([^}]+)\}/g)) {
    for (const part of m[1].split(",")) {
      const cleaned = part.trim().split(/\s+as\s+/i).pop().trim();
      if (cleaned) ex.add(cleaned);
    }
  }
  exportsByFile.set(path.resolve(file), ex);
}

for (const f of files) collectExports(f);

for (const f of files) {
  const text = fs.readFileSync(f, "utf8");
  const dir = path.dirname(f);
  for (const m of text.matchAll(/import\s+(?:(\{[^}]+\})|[A-Za-z_$][\w$]*)\s+from\s+["']([^"']+)["']/g)) {
    const spec = m[2];
    if (spec.startsWith("node:") || spec.startsWith("@") || spec.startsWith("https://")) continue;

    let resolved;
    if (spec.startsWith("/shared/")) {
      resolved = path.resolve("." + spec);
    } else if (spec.startsWith("./") || spec.startsWith("../")) {
      resolved = path.resolve(dir, spec);
    } else {
      errors.push(`Unsupported import specifier "${spec}" in ${f}`);
      continue;
    }

    if (!fs.existsSync(resolved)) {
      errors.push(`Missing module "${spec}" imported by ${f} (resolved: ${resolved})`);
      continue;
    }

    if (m[1]) {
      const targetExports = exportsByFile.get(resolved) || new Set();
      const names = m[1].slice(1, -1).split(",").map(s => s.trim().split(/\s+as\s+/i)[0].trim()).filter(Boolean);
      for (const name of names) {
        if (!targetExports.has(name)) {
          errors.push(`Export "${name}" not found in ${spec} (imported by ${f})`);
        }
      }
    }
  }
}

if (errors.length) {
  process.stderr.write("Type/module check failed:\n" + errors.map(e => `  - ${e}`).join("\n") + "\n");
  process.exit(1);
}
process.stdout.write(`Type & module check passed (${files.length} ESM modules verified).\n`);
