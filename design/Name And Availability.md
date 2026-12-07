# Name And Availability

## Decision (2026-12-01): Countersign

Countersign was not the first name: an earlier working name was changed to avoid a clash with an existing project. A countersign is a second signature that confirms a decision, which matches principle 4: automation proposes, a person signs it off.

| What | Identifier | Status |
|---|---|---|
| Product name | Countersign | |
| Local folder | ~/countersign | Done |
| GitHub repo | moncefabad/countersign-ui | Public since 2026-12-06 |
| shadcn registry namespace | @countersign | Not in the shadcn registry directory (631 registries listed on 2026-12-01) |
| Docs URL | countersign.moncef.co | Live 2026-12-07. countersign-ui.vercel.app (live 2026-12-06) keeps serving the same site, so existing installs still work |
| npm (later) | countersign-ui | Unused (404; re-checked 2026-12-03). Bare `countersign` is taken (a password strength library) |

Created so far: the GitHub repo (private) and the Vercel project with the docs site and registry. npm comes later.

A 404 means the name is unused today, not that npm will accept it: npm can refuse names that are too similar to existing ones. We'll only find out on first publish. A free vercel.app subdomain is claimed on the first deploy of a project with that name; someone else can take it before then.

Other uses of the word: an unrelated "Countersign" RFP tool on GitHub. Not a UI library.

## Method

```sh
gh repo view moncefabad/countersign-ui --json name
npm view countersign-ui name version
curl -sI https://countersign-ui.vercel.app      # x-vercel-error: DEPLOYMENT_NOT_FOUND = free
curl -s https://ui.shadcn.com/r/registries.json
```
