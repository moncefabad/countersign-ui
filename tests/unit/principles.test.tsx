/*
 * The Countersign principles as tests. If one of these fails, a component broke a rule of the system,
 * not just a snapshot.
 */
import * as React from "react";
import * as path from "node:path";
import { readFileSync, readdirSync } from "node:fs";
import ts from "typescript";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DECISION, DECISION_STATES, RUN, RUN_STATES, person } from "@/registry/countersign/lib/decision";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { DecisionTimeline, TimelineRow, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { ToolCallCard } from "@/registry/countersign/ui/tool-call-card";
import { ReviewPanel, type ReviewState } from "@/registry/countersign/ui/review-panel";
import { ConfidenceIndicator } from "@/registry/countersign/ui/confidence-indicator";
import { DataFreshness } from "@/registry/countersign/ui/data-freshness";
import { MetricTile } from "@/registry/countersign/ui/metric-tile";
import { DiffView } from "@/registry/countersign/ui/diff-view";
import { PreflightCheck } from "@/registry/countersign/ui/preflight-check";
import { nameRe } from "@/tests/name";

const SAM = person("Sam Reyes");
const PANEL = { actor: "Risk check", time: "14:04:31", title: "Buy 100 ORBT at $104.69", explanation: "Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469.", details: [{ key: "Rule", value: "max_trade_size" }] };

// ---------- 1. Status is never colour alone ----------
describe("Principle: status is never colour alone", () => {
  it("every decision state has a glyph and its vocabulary label (badge)", () => {
    for (const state of DECISION_STATES) {
      if (state === "proposed") continue; // never a standalone badge
      const { container, unmount } = render(<DecisionBadge state={state} />);
      expect(container.querySelector(`svg[data-state-glyph="${state}"]`), state).toBeInTheDocument();
      expect(container.textContent, state).toContain(DECISION[state].label);
      unmount();
    }
  });
  it("every decision state has a glyph and the label in its accessible name (timeline row)", () => {
    const entries: TimelineEntry[] = DECISION_STATES.map((state) => ({ id: state, state, summary: "s", actor: "Risk check", time: "14:00:00" }));
    render(<DecisionTimeline entries={entries} onSelect={() => {}} />);
    for (const state of DECISION_STATES) {
      const row = screen.getByRole("button", { name: nameRe(`${DECISION[state].label}, s, Risk check · 14:00:00`) });
      expect(row.querySelector(`svg[data-state-glyph="${state}"]`), state).toBeInTheDocument();
    }
  });
  it("every run state has a glyph (Ready excepted, by design) and its label (run status banner)", () => {
    for (const state of RUN_STATES) {
      const { container, unmount } = render(<RunStatusBanner state={state} summary="summary" />);
      if (state !== "ready") expect(container.querySelector(`svg[data-state-glyph="${state}"]`), state).toBeInTheDocument();
      expect(screen.getByText(RUN[state].label)).toBeInTheDocument();
      unmount();
    }
  });
  it("timeline rows render each state with glyph + label even outside a list", () => {
    for (const state of DECISION_STATES) {
      const { container, unmount } = render(<TimelineRow entry={{ id: state, state }} />);
      expect(container.querySelector("svg[data-state-glyph]")).toBeInTheDocument();
      expect(container.textContent).toContain(DECISION[state].label);
      unmount();
    }
  });
});

// ---------- 2. The accent never means status ----------
function Gallery() {
  const reviewStates: ReviewState[] = ["needs-review", "approving", "approved", "rejected", "expired", "rejected-check", "override", "override-ready", "overridden", "executed"];
  return (
    <div>
      {DECISION_STATES.filter((s) => s !== "proposed").map((s) => <DecisionBadge key={s} state={s as Exclude<typeof s, "proposed">} qualifier={{ qualifier: "simulated" }} />)}
      {RUN_STATES.map((s) => <RunStatusBanner key={s} state={s} summary="s" action={{ label: "Act" }} progress={{ current: 1, total: 2 }} />)}
      <DecisionTimeline selectedId="d-rejected" onSelect={() => {}} streaming run={{ current: 1, total: 2, onCancel: () => {} }} showMore={{ label: "Show 12 more", onClick: () => {} }}
        entries={[...DECISION_STATES.map((s) => ({ id: `d-${s}`, state: s, summary: "s" })), { id: "cs", kind: "countersigned", signedBy: SAM, time: "t" }, { id: "ov", kind: "override", signedBy: SAM, overriddenActor: "Risk check", original: "o", reason: "r" }]} />
      {reviewStates.map((s) => <ReviewPanel key={s} {...PANEL} state={s} allowOverride signedBy={SAM} signedAt="t" result="r" rejectedBy="Sam Reyes" onViewTimeline={() => {}} />)}
      <ExplanationCard outcome="unavailable" subject="s" time="t" explanation="No decision." />
      <OutageState body="b" />
      {(["executed", "not-executed", "unavailable", "running"] as const).map((s) => <ToolCallCard key={s} tool="t" status={s} input={{}} output={{}} error={{}} defaultExpanded />)}
      <ConfidenceIndicator value={0.4} />
      {(["live", "updated", "stale", "unknown"] as const).map((s) => <DataFreshness key={s} status={s} time="t" age="a" />)}
      <MetricTile label="m" value="v" qualifier={{ qualifier: "estimated" }} />
      <DiffView fields={[{ field: "a", before: "1", after: "2" }]} editedBy="Sam Reyes" editedAt="t" />
      <PreflightCheck checkCount={1} items={[{ id: "i", severity: "warning", title: "t", detail: "d", fixes: [{ id: "f", label: "Fix", appliedDetail: "a", runLabel: "Run with fix" }] }]} />
    </div>
  );
}

describe("Principle: the accent never means status", () => {
  it("accent tokens appear only for focus, primary actions, links, selection/arrival washes and the live pulse", () => {
    const { container } = render(<Gallery />);
    const offenders: string[] = [];
    for (const el of Array.from(container.querySelectorAll("*"))) {
      const cls = (el.getAttribute("class") ?? "") + " " + (el.getAttribute("style") ?? "");
      const tokens = cls.split(/\s+/).filter((t) => /accent/.test(t));
      for (const t of tokens) {
        const ok =
          /outline-accent-focus-ring/.test(t) ||
          (/accent-focus-ring/.test(t) && /focus-visible|data-\[state=open\]/.test(t)) ||
          (/accent-(default|hover|pressed|on-accent)/.test(t) && el.closest('[data-variant="primary"]')) ||
          (/accent-text/.test(t) && el.closest("button, a")) ||
          ((/bg-accent-subtle|--cs-accent-focus-ring\)\]/.test(t)) && el.closest("[data-selected], [aria-current]")) ||
          (/cs-wash-out/.test(t)) ||
          (/accent-live/.test(t) && el.closest("[data-live-pulse]"));
        if (!ok) offenders.push(`${el.tagName.toLowerCase()} ${t}`);
      }
      // Inline SVG markup (glyphs) may only reference the accent inside the live pulse.
      if (el.tagName.toLowerCase() === "svg" && /accent/.test(el.innerHTML) && !el.closest("[data-live-pulse]")) offenders.push(`svg ${el.getAttribute("data-state-glyph")}`);
    }
    expect(offenders, offenders.join("\n")).toEqual([]);
  });
  it("no state label, badge or glyph carries an accent token", () => {
    const { container } = render(<Gallery />);
    for (const el of Array.from(container.querySelectorAll("[data-decision-badge], [data-decision-badge] *, svg[data-state-glyph], [data-run-state] > div > div > span:first-child, [data-kind] > span:nth-child(2) > span:first-child"))) {
      const own = (el.getAttribute("class") ?? "") + (el.tagName.toLowerCase() === "svg" ? "" : "");
      if (el.closest("[data-selected], [aria-current]") && /bg-accent-subtle|accent-focus-ring/.test(own)) continue;
      if (el.hasAttribute("data-live-pulse")) continue;
      expect(own, el.outerHTML.slice(0, 120)).not.toMatch(/accent/);
    }
  });
  it("source scan: registry components never use ion primitives directly", () => {
    const dir = path.resolve(__dirname, "../../registry/countersign/ui");
    for (const f of readdirSync(dir)) {
      const src = readFileSync(path.join(dir, f), "utf8");
      expect(src, f).not.toMatch(/color-ion|--cs-color-ion|#03B4FE|ion-\d{2,3}/i);
      if (f !== "glyph.tsx" && f !== "data-freshness.tsx") expect(src, f).not.toMatch(/accent-live/);
    }
  });
});

// ---------- 3. A failure is never a decision ----------
const ALLOWED_NEGATIONS = /isn[’']t a rejection|none were rejected|rejected 0/gi;
function assertNotARejection(container: HTMLElement) {
  expect(container.querySelector('[data-state-glyph="rejected"]')).toBeNull();
  expect(container.innerHTML).not.toMatch(/status-negative/);
  const text = (container.textContent ?? "").replace(ALLOWED_NEGATIONS, "");
  expect(text).not.toMatch(/reject|denied|blocked/i);
}
describe("Principle: a failure is never a decision", () => {
  it("Unavailable never renders rejection wording or the negative colour role", () => {
    const cases: React.ReactElement[] = [
      <DecisionBadge key="b" state="unavailable" />,
      <DecisionTimeline key="t" entries={[{ id: "u", state: "unavailable", summary: "Risk check didn’t respond in 10 s", time: "13:58:40" }, { id: "g", kind: "grouped", state: "unavailable", range: "steps 88–96", summary: "9 proposals had no risk review; nothing ran.", entries: [{ id: "g1", state: "unavailable" }] }]} onSelect={() => {}} />,
      <ExplanationCard key="e" outcome="unavailable" subject="Step 97 · BUY 60 ORBT" time="13:58:40" explanation="No decision. Risk check didn’t respond within 10 s, so nothing ran. This isn’t a rejection." />,
      <OutageState key="o" body="Risk check hasn’t responded since 13:58:40. 9 proposals are waiting for a risk review; none were rejected and nothing ran." />,
      <ToolCallCard key="c" tool="email.send" status="unavailable" error={{ error: "malformed_json" }} explanation="The copilot’s reply couldn’t be read, so nothing was sent. This isn’t a rejection." defaultExpanded />,
    ];
    for (const el of cases) { const { container, unmount } = render(el); assertNotARejection(container); unmount(); }
  });
  it("Approved, not executed is a fault, not a rejection", () => {
    const { container } = render(<DecisionBadge state="not-executed" />);
    assertNotARejection(container);
    expect(container.innerHTML).toMatch(/status-fault/);
  });
  it("a run with faults can't read Completed", () => {
    render(<RunStatusBanner state="completed-errors" summary="9 steps had no risk review because Risk check was unavailable." />);
    expect(screen.queryByText("Completed")).toBeNull();
    expect(screen.getByText("Completed with errors")).toBeInTheDocument();
  });
});

// ---------- 4. Override needs a reason; the original rejection always renders ----------
describe("Principle: override needs a reason", () => {
  it("the confirm stays unavailable until the trimmed reason is non-empty, with the hint wired by aria-describedby", async () => {
    const onOverride = vi.fn();
    render(<ReviewPanel {...PANEL} state="override" allowOverride onOverride={onOverride} />);
    const confirm = screen.getByRole("button", { name: "Override and approve" });
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    expect(confirm).toHaveAccessibleDescription("Write a reason to enable Override and approve.");
    expect(confirm).not.toHaveAttribute("data-variant", "primary");
    await userEvent.click(confirm);
    expect(onOverride).not.toHaveBeenCalled();
    const field = screen.getByLabelText(/Reason \(required\)/);
    await userEvent.type(field, "   ");
    expect(confirm).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(confirm);
    expect(onOverride).not.toHaveBeenCalled();
    await userEvent.type(field, " Hedging an existing short position. ");
    expect(confirm).not.toHaveAttribute("aria-disabled");
    await userEvent.click(confirm);
    expect(onOverride).toHaveBeenCalledWith("Hedging an existing short position.");
  });
  it("Override… opens the form and focuses the reason; Keep rejected returns focus to Override…", async () => {
    render(<ReviewPanel {...PANEL} state="rejected-check" allowOverride />);
    await userEvent.click(screen.getByRole("button", { name: "Override…" }));
    expect(screen.getByLabelText(/Reason \(required\)/)).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Keep rejected" }));
    expect(screen.getByRole("button", { name: "Override…" })).toHaveFocus();
  });
  it("overrides are off by default", () => {
    render(<ReviewPanel {...PANEL} state="rejected-check" />);
    expect(screen.queryByRole("button", { name: "Override…" })).toBeNull();
  });
  it("the original rejection always renders after an override (panel and timeline)", () => {
    const { container, unmount } = render(<ReviewPanel {...PANEL} state="overridden" signedBy={SAM} signedAt="14:07:30" overrideReason="hedging an existing short position." />);
    expect(container.querySelector("[data-original-rejection]")).toHaveTextContent("Original: Rejected by Risk check, kept on the record");
    expect(screen.getByText("Overridden · Sam Reyes")).toBeInTheDocument();
    unmount();
    render(<DecisionTimeline entries={[{ id: "o", kind: "override", signedBy: SAM, overriddenActor: "Risk check", original: "Rejected by Risk check · max trade size", reason: "r" }]} />);
    expect(screen.getByText("Original: Rejected by Risk check · max trade size")).toBeInTheDocument();
  });
});

// ---------- 5. Countersign is human-only (type system) ----------
describe("Principle: countersign is human-only", () => {
  it("passing an agent, check or system actor to signedBy is a TypeScript error", () => {
    const root = path.resolve(__dirname, "../..");
    const file = path.join(root, "tests/types/human-only.tsx");
    const cfg = ts.getParsedCommandLineOfConfigFile(path.join(root, "tsconfig.json"), {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} })!;
    // Compile the type test with every @ts-expect-error removed: each removed line must then fail.
    const src = readFileSync(file, "utf8");
    const stripped = src.replace(/\/\/ @ts-expect-error[^\n]*/g, "//");
    const host = ts.createCompilerHost({ ...cfg.options, noEmit: true, incremental: false });
    const orig = host.getSourceFile.bind(host);
    host.getSourceFile = (name, lang, ...rest) => (path.resolve(name) === file ? ts.createSourceFile(name, stripped, lang, true, ts.ScriptKind.TSX) : orig(name, lang, ...rest));
    const program = ts.createProgram([file], { ...cfg.options, noEmit: true, incremental: false }, host);
    const diags = ts.getPreEmitDiagnostics(program).filter((d) => d.file && path.resolve(d.file.fileName) === file);
    const lines = new Set(diags.map((d) => d.file!.getLineAndCharacterOfPosition(d.start!).line));
    const expected = src.split("\n").flatMap((l, i) => (l.includes("@ts-expect-error") ? [i + 1] : []));
    expect(expected.length).toBe(7);
    for (const line of expected) expect(lines.has(line), `line ${line + 1} should be a type error`).toBe(true);
    // And the valid human signers compile cleanly.
    const okLines = src.split("\n").flatMap((l, i) => (/person\("Sam Reyes"\)|kind: "person"/.test(l) && !l.includes("expect-error") ? [i] : []));
    for (const line of okLines) expect(lines.has(line)).toBe(false);
  }, 30000);
});
