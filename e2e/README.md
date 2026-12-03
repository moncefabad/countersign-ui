# E2E notes

- **Evidence:** every failure prints its error (axe failures list every violation with rule, impact and targets), writes a JSON report to `e2e-report/`, and keeps a trace and a screenshot in `test-results/` (both ignored by git). axe analysis times are recorded as `axe-ms` annotations.
- **No fixed sleeps.** Waits are state-based. `settle()` (in `axe-helper.ts`) waits until finite animations have finished, polled from the test side so it also works with a paused page clock.
- **Time:** `freezeClock()` installs Playwright's fake clock and pauses it; the copilot countdown and the trading live run only move with `page.clock.runFor()`.
- **Audits with a frozen clock (`axeWhileFrozen` in `demos.spec.ts`):** axe schedules its own work with `setTimeout`, so the clock is resumed for the audit, and animations and transitions are set to zero duration while axe runs. **It audits the final state of each animation, not frames mid-animation.** A streaming row mid-fade is a transient by design; its end state is what the audit checks. The same applies to the countersign stroke and the audit line in the copilot audits.
- **One page per test** for anything that loads pages (axe, 390 px checks, target size): multi-page tests ran out of their 30 s budget under load.
- **Load testing:** `THROTTLE=4 npx playwright test --repeat-each=5 --workers=12 --output=test-results-load` throttles the page CPU through CDP. Use a separate `--output` folder per concurrent run.
