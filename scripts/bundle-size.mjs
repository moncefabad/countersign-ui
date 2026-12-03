// node scripts/bundle-size.mjs: gzipped size of each registry item. Writes design/Bundle Sizes.md.
// Bundles each item's entry with rolldown (already installed with Vitest/Vite), minified, three ways:
//  - source: the files shadcn copies into your project for this item alone (gzipped TSX, not minified);
//  - own: the item plus its registry dependencies, minified, with every npm package external;
//  - with npm: the same plus its npm dependencies (radix-ui, lucide-react, cva, clsx, tailwind-merge),
//    with only react and react-dom external, i.e. roughly what it adds to a page.
import { readFileSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import path from "node:path";
import { rolldown } from "rolldown";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
const reg = JSON.parse(readFileSync(path.join(ROOT, "registry.json"), "utf8"));
const kb = (n) => `${(n / 1024).toFixed(1)} kB`;
const gz = (s) => gzipSync(s, { level: 9 }).length;

async function bundle(entry, external) {
  const b = await rolldown({
    input: entry,
    external,
    resolve: { alias: { "@": ROOT } },
    transform: { jsx: "react-jsx" },
    logLevel: "silent",
    treeshake: true,
  });
  const { output } = await b.generate({ format: "esm", minify: true });
  await b.close();
  return output.filter((o) => o.type === "chunk").map((o) => o.code).join("\n");
}

const rows = [];
for (const item of reg.items) {
  const ts = item.files.filter((f) => /\.tsx?$/.test(f.path));
  if (!ts.length) { const css = readFileSync(path.join(ROOT, item.files[0].path), "utf8"); rows.push([item.name, gz(css), null, null]); continue; }
  const source = gz(item.files.map((f) => readFileSync(path.join(ROOT, f.path), "utf8")).join("\n"));
  const entry = path.join(ROOT, ts[ts.length - 1].path);
  const own = gz(await bundle(entry, (id) => !id.startsWith(".") && !id.startsWith("@/") && !path.isAbsolute(id)));
  const withNpm = gz(await bundle(entry, (id) => /^(react|react-dom)(\/|$)/.test(id)));
  rows.push([item.name, source, own, withNpm]);
}

const md = `# Bundle Sizes

Gzipped size of each \`@countersign\` registry item, measured on ${new Date().toISOString().slice(0, 10)} by \`node scripts/bundle-size.mjs\` (rolldown ${JSON.parse(readFileSync(path.join(ROOT, "node_modules/rolldown/package.json"), "utf8")).version}, minified ESM, gzip level 9).

- **Source:** the files shadcn copies into your project for this item alone (TypeScript, not minified).
- **Own (min + gz):** the item plus its registry dependencies, minified, with every npm package external. What Countersign itself adds.
- **With npm deps (min + gz):** the same plus its npm dependencies (Radix, Lucide icons used, cva, clsx, tailwind-merge), with only React external. Roughly what the item adds to a page on its own; shared dependencies are paid once per page.

The CSS (\`tokens\`) is the full token file; Tailwind adds the utility classes your components use on top.

**About 9 kB of every "with npm deps" figure is \`tailwind-merge\`** (inside \`utils\`). It stays (decision 2026-12-03): almost every shadcn project already has it for its own \`cn()\`, so for most users the real extra cost is close to zero, and swapping it for plain \`clsx\` would make class overrides from consumers unreliable.

| Item | Source (gz) | Own (min + gz) | With npm deps (min + gz) |
|---|---|---|---|
${rows.map(([n, s, o, w]) => `| \`${n}\` | ${kb(s)} | ${o === null ? "—" : kb(o)} | ${w === null ? "—" : kb(w)} |`).join("\n")}
`;
writeFileSync(path.join(ROOT, "design/Bundle Sizes.md"), md);
console.log(md);
