// /llms.txt: an index of the Markdown pages for agents, with absolute links on whichever host serves it
// (production, a preview or localhost). Entries are generated into docs/site/llms.generated.ts by scripts/design-md.mjs.
import { REGISTRY_URL, SITE_URL } from "@/docs/site/content";
import { LLMS_ENTRIES } from "@/docs/site/llms.generated";

export const dynamic = "force-static";

export function GET() {
  const body = [
    "# Countersign",
    "",
    `> Design system for interfaces where automation decides and people countersign. Registry: ${REGISTRY_URL}/{name}.json (shadcn namespace @countersign).`,
    "",
    ...LLMS_ENTRIES.map((e) => `- [${e.title}](${SITE_URL}${e.path}): ${e.summary}`),
    "",
  ].join("\n");
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
