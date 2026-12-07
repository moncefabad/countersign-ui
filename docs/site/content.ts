import components from "@/content/components.json";
import componentDocs from "@/tokens/component-docs.json";

export type PropRow = { name: string; type: string; default: string; figma: string };
export type ComponentEntry = {
  slug: string; name: string; docs: string; exports: string[]; summary: string; group: "core" | "trust";
  figma: { set: string; node: string; variants: number }[];
  props: PropRow[];
};
export type ComponentDoc = { n: string; purpose: string; anatomy: string[]; props: string[]; states: string; do: string[]; dont: string[]; copy: string[]; a11y: string[]; tokens: string[] };

export const COMPONENTS = components as ComponentEntry[];
export const FIGMA_FILE = "MVpDNiTesFds85zGJX91RN";
export const GITHUB_URL = "https://github.com/moncefabad/countersign-ui";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3100";
export const IS_LOCAL = SITE_URL.startsWith("http://localhost");
export const REGISTRY_URL = process.env.NEXT_PUBLIC_REGISTRY_URL ?? `${SITE_URL}/r`;

export function getComponent(slug: string) {
  const c = COMPONENTS.find((x) => x.slug === slug);
  if (!c) return null;
  const doc = (componentDocs as ComponentDoc[]).find((d) => d.n === c.docs)!;
  return { ...c, doc };
}

export const figmaUrl = (node: string) => `https://www.figma.com/design/${FIGMA_FILE}/Countersign?node-id=${node.replace(":", "-")}`;
