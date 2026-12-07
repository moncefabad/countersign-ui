import tokens from "@/tokens/countersign.tokens.json";

type Leaf = { $type: string; $value: unknown; $extensions?: { "com.countersign"?: { modes?: Record<string, unknown>; figma?: string; lineHeightPx?: number; letterSpacingEm?: number } } };
const T = tokens as unknown as Record<string, unknown>;

function get(path: string): Leaf {
  return path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], T) as Leaf;
}
function resolve(v: unknown, mode?: string): unknown {
  if (typeof v === "string" && v.startsWith("{")) {
    const leaf = get(v.slice(1, -1));
    const m = leaf.$extensions?.["com.countersign"]?.modes;
    return resolve(m && mode ? m[mode] : leaf.$value, mode);
  }
  return v;
}
const hex = (v: unknown) => (v as { hex: string; alpha?: number }).hex.toUpperCase();

export type ColorRow = { name: string; cssVar: string; dark: string; light: string; alias: [string, string] };

export function colorGroup(group: "surface" | "border" | "text" | "action" | "accent" | "status"): ColorRow[] {
  const out: ColorRow[] = [];
  const walk = (obj: Record<string, unknown>, p: string[]) => {
    for (const [k, v] of Object.entries(obj)) {
      if (k.startsWith("$")) continue;
      const leaf = v as Leaf;
      if (leaf && typeof leaf === "object" && "$type" in leaf) {
        const modes = leaf.$extensions!["com.countersign"]!.modes!;
        const path = [...p, k].join("/");
        out.push({ name: path, cssVar: `--cs-${path.replaceAll("/", "-")}`, dark: hex(resolve(modes.Dark, "Dark")), light: hex(resolve(modes.Light, "Light")), alias: [String(modes.Dark).replace(/[{}]|color\./g, "").replace(".", "/"), String(modes.Light).replace(/[{}]|color\./g, "").replace(".", "/")] });
      } else walk(v as Record<string, unknown>, [...p, k]);
    }
  };
  walk(T[group] as Record<string, unknown>, [group]);
  return out;
}

export function typeStyles() {
  return Object.entries(T.typography as Record<string, Leaf>).map(([k, leaf]) => {
    const v = leaf.$value as { fontWeight: number; fontSize: { value: number }; fontFamily: string };
    const ext = leaf.$extensions!["com.countersign"]!;
    return { slug: k, figma: ext.figma!, size: v.fontSize.value, line: ext.lineHeightPx!, tracking: ext.letterSpacingEm!, weight: v.fontWeight, mono: v.fontFamily.includes("mono") };
  });
}

export function scale(group: "space" | "radius" | "density") {
  return Object.entries(T[group] as Record<string, Leaf>).map(([k, leaf]) => {
    const modes = leaf.$extensions?.["com.countersign"]?.modes;
    const val = (x: unknown) => (resolve(x) as { value: number }).value;
    return { name: `${group}/${k}`, cssVar: `--cs-${group}-${k}`, value: modes ? `${val(modes.Compact)} / ${val(modes.Comfortable)}` : String(val(leaf.$value)), px: modes ? val(modes.Compact) : val(leaf.$value) };
  });
}

export function motionTokens() {
  const m = T.motion as Record<string, Record<string, Leaf>>;
  return [
    ...Object.entries(m.duration).map(([k, l]) => ({ name: `duration/${k}`, cssVar: `--cs-motion-duration-${k}`, value: `${(l.$value as { value: number }).value} ms` })),
    ...Object.entries(m.easing).map(([k, l]) => ({ name: `easing/${k}`, cssVar: `--cs-motion-easing-${k}`, value: `cubic-bezier(${(l.$value as number[]).join(", ")})` })),
  ];
}
