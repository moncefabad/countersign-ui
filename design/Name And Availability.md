# Name And Availability

## Decision (2026-12-01): Countersign

Moncef chose to rename to **Countersign**. The "Verdict Design System" Storybook at verdict-ds.vercel.app, with its stamp and risk badge, is too close. A countersign is a second signature that confirms a decision, which matches principle 4.

| What | Identifier | Status, re-checked 2026-12-01 |
|---|---|---|
| Product name | Countersign | |
| Local folder | ~/countersign (renamed from ~/verdict) | Done |
| GitHub repo | moncefabad/countersign-ui | Free (`gh repo view`: not found) |
| shadcn registry namespace | @countersign | Not in the shadcn registry directory |
| Docs URL | **countersign-ui.vercel.app** | Free (`DEPLOYMENT_NOT_FOUND`). countersign.vercel.app is taken (returns 200), so it's the fallback in the brief |
| npm (later) | countersign-ui | Unused (404). Bare `countersign` is taken (a password strength library) |

Re-check every identifier before Step 5. Nothing has been created publicly.

Naming: "verdict" is dropped everywhere, including in component names ("Verdict badge" → "Decision badge").

---

The original Step 1 check follows, kept for the record.

Checked 2026-12-01. Nothing was created publicly: no repo, no npm account or package, no Vercel project.

## Recommendation

| What | Recommended | Fallback 1 | Fallback 2 |
|---|---|---|---|
| Product name | **Verdict** (written "Verdict UI" wherever it needs a qualifier) | Verdict UI everywhere | Countersign UI (full rename) |
| GitHub repo | **moncefabad/verdict-ui** | moncefabad/verdict | moncefabad/countersign-ui |
| shadcn registry namespace | **@verdict** (`npx shadcn add @verdict/verdict-badge`) | @verdict-ui | @countersign |
| npm name (reserved for later) | **verdict-ui** | @moncefabad/verdict (needs a free npm account first) | countersign-ui |
| Docs URL | **verdict-ui.vercel.app** | verdictui.vercel.app | countersign-ui.vercel.app |
| Local folder | ~/verdict (already created) | | |

Why `verdict-ui` and not bare `verdict`: the bare name is taken on npm and on vercel.app, and "Verdict" is crowded in AI tooling (an LLM-as-judge library, an AI evaluation engine with an MCP server). One qualifier, used the same way in the repo, package and URL, keeps search and install commands consistent.

**Decision needed (see the end):** a small, third-party "Verdict Design System" Storybook is live at verdict-ds.vercel.app. Its story list includes a `VerdictStamp` and a `RiskBadge`. That's close to our concept. I recommend keeping the name anyway, for the reasons below, but this is your call before the name goes into Figma.

## Results

### GitHub (`gh repo view`)

| Repo | Result |
|---|---|
| moncefabad/verdict | Free (not found) |
| moncefabad/verdict-ui | Free (not found) |
| moncefabad/countersign-ui | Free (not found) |

### npm (`npm view <name>`, registry search)

| Name | Result |
|---|---|
| verdict | **Taken.** "A lightweight rules engine/decision tree", v1.0.7, last modified 2022-05-23 |
| verdict-ui | Not found (404) |
| verdictui | Not found (404) |
| @moncefabad/verdict | Not found. The `@moncefabad` scope needs an npm account or org called `moncefabad`; the registry user lookup found none. Creating one is free, but it's a public account, so I didn't. |
| @verdict/ui | Not found, but the `@verdict` scope would need an npm org called `verdict`, which we can't assume we'd get |
| countersign | Taken (a password strength library) |
| countersign-ui | Not found (404) |

A 404 means the name is unused today, not that npm will accept it: npm can refuse names that are too similar to existing ones. We'll only find out on first publish, which needs your OK anyway.

Related npm packages that share the word: `@verdict-ai/*` (an AI evaluation engine with CLI, SDK and MCP server, v0.4.0, created 2026-11-06), `verdict.js` (rule composition). None is a UI library.

### Vercel subdomains (`curl -I`)

| Host | Result |
|---|---|
| verdict.vercel.app | **Taken.** Returns 308 to an unrelated path. Not ours (no Verdict project in team MandM). |
| verdict-ui.vercel.app | Free (`DEPLOYMENT_NOT_FOUND`) |
| verdictui.vercel.app | Free (`DEPLOYMENT_NOT_FOUND`) |
| verdict-kit.vercel.app, verdictkit.vercel.app, verdict-design.vercel.app | Free |
| verdict-ds.vercel.app | **Taken**: "Verdict Design System - Storybook" (see below) |
| countersign-ui.vercel.app | Free |

A free subdomain is claimed on first deploy of a project with that name. Someone else can take it before then.

### shadcn registry directory

`ui.shadcn.com/r/registries.json` lists 631 registries. None contains "verdict" or "countersign". In a consumer's `components.json` the namespace is theirs to choose, so `@verdict` only matters for the public directory and our docs.

### Existing design systems or UI libraries called Verdict

| Found | What it is | Risk |
|---|---|---|
| verdict-ds.vercel.app | A Storybook titled "Verdict Design System". 74 stories: foundations (colour roles, measured contrast), primitives (Button, Tooltip, Panel, Kbd), compounds (Checkbox, FilterPill, Segmented), domain components (`RiskBadge`, `VerdictStamp`) and a set of "what the checks caught" stories about contrast enforcement. Not in team MandM, so not yours. | **High overlap in concept.** No GitHub repo, npm package or web search result found under that name, so its reach looks small today. |
| Verdict (Tailkits) | A paid Next.js/Astro template for law firms | Low. Different category |
| @verdify/ui | A React component library with a different name | Low |
| haizelabs/verdict (353 stars) | Inference-time scaling for LLM-as-a-judge | Medium for search: same AI audience, not UI |
| @verdict-ai/* | AI evaluation engine with an MCP server | Medium for search: same AI audience, not UI |
| verdict-project/verdict (251 stars) | Approximate query analytics engine | Low |

What I looked at for verdict-ds: only its HTTP headers and its public story index (titles). I didn't open its pages or look at its visuals, so nothing in Verdict can be influenced by it. Let's keep it that way.

## Why I still recommend Verdict

- The name *is* the concept: every screen shows a verdict, and the hero component is the verdict badge. A rename costs that.
- Nothing is public yet, so the clash costs nothing today. It only gets more expensive after the Figma library and repo exist.
- The other project shows no repo, package or search presence. Ours will have a repo, a registry, a docs site and a case study, and a clear qualifier ("Verdict UI").
- The risk that remains is that Verdict looks derivative to someone who has seen both. Mitigation: we never look at theirs, and our case study shows the lineage (the trading console's decision state model, dated 2026-12-01).

If you'd rather have full distance, **Countersign UI** is the strongest alternative I checked. The metaphor holds ("a person countersigns what automation decided", which is principle 4). The repo, npm `countersign-ui` and `countersign-ui.vercel.app` are all free. The bare `countersign` npm name is taken, and there's an unrelated "Countersign" RFP tool on GitHub (58 stars).

## Method

```sh
gh repo view moncefabad/<name> --json name
npm view <name> name version description time.modified repository.url
curl -s "https://registry.npmjs.org/-/v1/search?text=verdict&size=20"
curl -s https://registry.npmjs.org/-/user/org.couchdb.user:moncefabad
curl -sI https://<name>.vercel.app      # x-vercel-error: DEPLOYMENT_NOT_FOUND = free
curl -s https://verdict-ds.vercel.app/index.json   # story titles only
curl -s https://ui.shadcn.com/r/registries.json
gh search repos verdict --sort stars; gh search repos "verdict design system"; gh search repos "verdict ui"
```

Plus web searches for "Verdict Design System" and "Verdict UI component library React", and a Vercel API check of team MandM's projects for "verdict" (none).
