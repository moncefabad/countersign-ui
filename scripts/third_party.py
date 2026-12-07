"""Regenerates the dependency sections of THIRD PARTY NOTICES.md from package.json and node_modules.

Run after `npm ci`: python3 -I scripts/third_party.py
"""
import collections, glob, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
pkg = json.load(open("package.json"))

def info(name):
    d = json.load(open(f"node_modules/{name}/package.json"))
    lic = d.get("license", "UNKNOWN")
    return d["version"], lic if isinstance(lic, str) else lic.get("type", "?")

ROLE = {
    "class-variance-authority": "Component variants (registry)", "clsx": "Class names (registry)", "tailwind-merge": "Class merging (registry)",
    "lucide-react": "Interface icons (registry)", "radix-ui": "Accessible primitives: dialog, select, tabs, tooltip, toast, checkbox, switch (registry)",
    "react": "UI runtime", "react-dom": "UI runtime", "next": "Docs site framework", "geist": "Fonts (docs site; recommended for consumers)",
    "tailwindcss": "Styling (registry peer)", "@tailwindcss/postcss": "Tailwind build", "typescript": "Type checking", "eslint": "Linting", "eslint-config-next": "Lint rules",
    "vitest": "Unit tests", "@vitejs/plugin-react": "Unit tests", "jsdom": "Unit tests", "@testing-library/react": "Unit tests", "@testing-library/user-event": "Unit tests",
    "@testing-library/jest-dom": "Unit tests", "@playwright/test": "Keyboard and axe tests", "@axe-core/playwright": "Accessibility tests", "lighthouse": "Local Lighthouse",
    "shadcn": "Registry build and install (CLI)", "ai": "AI SDK connection tests and example (scripted model, no network)", "rolldown": "Bundle-size measurement (scripts/bundle-size.mjs)", "marked": "Renders DESIGN.md on the For AI agents page (server-side, at build time)", "@types/node": "Types", "@types/react": "Types", "@types/react-dom": "Types",
}

rows = []
for group, deps in (("dependency", pkg["dependencies"]), ("devDependency", pkg["devDependencies"])):
    for n in sorted(deps):
        v, l = info(n)
        rows.append(f"| `{n}` | {v} | {group} | {l} | {ROLE.get(n, '')} |")

allp = {}
for p in glob.glob("node_modules/**/package.json", recursive=True):
    parts = p.split(os.sep)
    idx = max(i for i, x in enumerate(parts) if x == "node_modules")
    rest = parts[idx + 1:-1]
    if not rest or (rest[0].startswith("@") and len(rest) != 2) or (not rest[0].startswith("@") and len(rest) != 1):
        continue
    try:
        d = json.load(open(p))
    except Exception:
        continue
    if "name" not in d or "version" not in d:
        continue
    lic = d.get("license") or "UNKNOWN"
    allp[(d["name"], d["version"])] = lic if isinstance(lic, str) else lic.get("type", "?")

counts = collections.Counter(allp.values()).most_common()
inventory = "\n".join(f"| `{n}` | {v} | {l} |" for (n, v), l in sorted(allp.items()))

section = f"""<!-- generated:dependencies:start (python3 -I scripts/third_party.py) -->
## Direct npm dependencies

| Package | Version | Kind | Licence | Used for |
|---|---|---|---|---|
{chr(10).join(rows)}

## All installed packages

{len(allp)} packages are installed by `npm ci` (direct and transitive). By licence: {", ".join(f"{l} {c}" for l, c in counts)}.

<details>
<summary>Full inventory</summary>

| Package | Version | Licence |
|---|---|---|
{inventory}

</details>
<!-- generated:dependencies:end -->"""

path = "THIRD PARTY NOTICES.md"
s = open(path).read()
a, b = "<!-- generated:dependencies:start", "<!-- generated:dependencies:end -->"
if a in s:
    s = s[: s.index(a)] + section + s[s.index(b) + len(b):]
else:
    s = s.replace("\n---\n\n## Lucide: ISC License", "\n" + section + "\n\n---\n\n## Lucide: ISC License", 1)
open(path, "w").write(s)
print(len(rows), "direct,", len(allp), "installed")
