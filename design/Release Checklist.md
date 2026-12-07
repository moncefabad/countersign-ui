# Release Checklist

Run in order for every release of the docs site and registry. A failing or unexplained step blocks the release: investigate, never rerun until green.

## Before deploying

1. `npm run check` with nothing listening on :3100 (`lsof -ti tcp:3100 -sTCP:LISTEN` prints nothing). It runs token parity, contrast, the DESIGN.md drift check, typecheck, lint, unit tests, the production build and the Playwright suite on a fresh server.
2. Commit. The deploy is made from the commit, not the working tree.

## Deploy (Vercel CLI, no Git link)

3. Export the commit outside the repo: `git archive <commit> | tar -x -C <dir>`, then copy `.vercel/project.json` into `<dir>/.vercel/` (don't run `vercel link` there: it writes an OIDC token to `.env.local`). `.vercelignore` keeps documentation images, recordings, agent-test data and env files out of the upload.
4. Preview first: `npx vercel@<version> deploy --target preview`. Production only on an explicit go: `--prod`. A project's first deployment goes to production even without `--prod`.
5. Previews are behind Vercel Authentication. For automated checks on a preview, use a temporary Protection Bypass for Automation secret: kept in a file outside the repo, sent only as the `x-vercel-protection-bypass` header, never printed or saved in reports (Lighthouse reports record headers), revoked and deleted afterwards.

## Verify production

6. Every page returns 200: home, `/getting-started`, `/for-ai-agents`, both demos, component pages. `/r/registry.json`, `/r/<name>.json`, `/llms.txt` and `/DESIGN.md` load, and the pages print `https://countersign-ui.vercel.app/r/{name}.json`.
7. No response mentions `localhost`, a preview host or the team slug; the security headers (CSP `frame-ancestors`, `X-Frame-Options`, `nosniff`, referrer and permissions policies) and HSTS are on every response.
8. **Install test**, against the live registry, in a new app:

   ```sh
   node scripts/install-test.mjs                    # default: --registry https://countersign-ui.vercel.app/r, a new temp folder
   ```

   It creates a fresh Next.js app outside the repo (`create-next-app` at the repo's Next.js version, `shadcn@latest init --defaults`), follows only the README steps (registry in `components.json`, `shadcn@latest add @countersign/review-panel @countersign/run-status-banner`, import `styles/countersign.css`, render both), and checks four cases: Geist loaded and not loaded, each in dark and with `data-theme="light"`. Per case: the fonts Chromium actually used are sans for the panel text (Geist when loaded) and never a serif, mono text is mono, the theme applied, Approve works, no console errors. Screenshots: `<work>/shots/InstallTest<Geist|NoGeist><Dark|Light>.png`. Exit code 1 on any failure.
9. Lighthouse (mobile and desktop) on home and `/demos/copilot`: 100 in every category, or explain the gap.
10. Screenshots of home, a component page and both demos at 1440 and 390.

## After

11. Push the deployed commit; CI must be green.
12. Remove deployments that are no longer needed (old previews, superseded production builds once the new one is verified).
13. Progress Log entry: what was deployed (commit), the checks and anything that went wrong.
