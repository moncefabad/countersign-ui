import { COMPONENTS } from "@/docs/site/content";

export type NavItem = { href: string; label: string };
export type NavGroup = { title: string; items: NavItem[] };

export const FOUNDATIONS = [
  { slug: "colour", label: "Colour" },
  { slug: "type", label: "Type" },
  { slug: "spacing", label: "Spacing and density" },
  { slug: "radius", label: "Radius" },
  { slug: "elevation", label: "Elevation and focus" },
  { slug: "motion", label: "Motion" },
] as const;

export const NAV: NavGroup[] = [
  { title: "Start", items: [{ href: "/getting-started", label: "Getting started" }, { href: "/principles", label: "Principles" }, { href: "/vocabulary", label: "Decision-state vocabulary" }, { href: "/voice-and-copy", label: "Voice and copy" }, { href: "/for-ai-agents", label: "For AI agents" }] },
  { title: "Guides", items: [{ href: "/sign-off", label: "Sign-off" }, { href: "/group-review", label: "Group review" }, { href: "/standing-permission", label: "Standing permission" }, { href: "/undo-and-receipt", label: "Undo and receipt" }, { href: "/langgraph", label: "LangGraph" }, { href: "/your-theme", label: "Your app’s theme" }] },
  { title: "Foundations", items: FOUNDATIONS.map((f) => ({ href: `/foundations/${f.slug}`, label: f.label })) },
  { title: "Trust components", items: COMPONENTS.filter((c) => c.group === "trust").map((c) => ({ href: `/components/${c.slug}`, label: c.name })) },
  { title: "Core components", items: COMPONENTS.filter((c) => c.group === "core").map((c) => ({ href: `/components/${c.slug}`, label: c.name })) },
  { title: "Demos", items: [{ href: "/demos/copilot", label: "Copilot review queue" }, { href: "/demos/trading", label: "Strategy run review" }, { href: "/demos/payment", label: "Supplier payment" }, { href: "/demos/refunds", label: "14 refunds" }, { href: "/demos/desk", label: "Review desk" }, { href: "/demos/permission", label: "Should the agent stop asking?" }] },
];
