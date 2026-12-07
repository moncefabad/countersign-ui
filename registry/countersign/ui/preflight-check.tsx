"use client";

import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { Button } from "@/registry/countersign/ui/button";

/*
 * Pre-flight check. Figma: Trust › Pre-flight check (36:855; result warnings | fix-chosen | blocking | clear),
 * Pre-flight check item (36:770; severity warning | blocking × state open | fixed).
 * Catches settings that will make a run fail or reject, with one-click fixes. Fixes are labelled with their
 * result and never applied silently: the new value shows, with Undo. The primary appears only once a fix is
 * chosen and names it ("Run with quantity 66"); before that there's only a neutral ghost "Run anyway".
 * Blocking items remove the run buttons until a fix is chosen. Warnings never block.
 *
 * The `result` (Figma property) is derived from the items and the chosen fixes.
 */

export type PreflightFix = {
  id: string;
  /** Says the result: "Set quantity to 66". */
  label: string;
  /** Plain words with numbers: "66 × $151.50 = $9,999, so each trade stays under the $10,000 cap up to $151.50." */
  math?: string;
  /** Shown once applied: "Quantity set to 66. 66 × $151.50 = $9,999. BUYs fit the $10,000 cap up to $151.50." */
  appliedDetail: string;
  /** The primary's label when this fix is chosen: "Run with quantity 66". */
  runLabel: string;
};

export type PreflightItem = {
  id: string;
  severity: "warning" | "blocking";
  /** The consequence: "Most BUYs will be rejected." */
  title: string;
  /** The mechanism with numbers. */
  detail: string;
  fixes: PreflightFix[];
};

export type PreflightResult = "warnings" | "fix-chosen" | "blocking" | "clear";

export type PreflightCheckProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  items: PreflightItem[];
  /** Total checks that ran, including the ones that passed ("4 checks"). */
  checkCount: number;
  /** Shown when nothing needs attention. */
  clearNote?: string;
  /** Chosen fix per item id (controlled). */
  chosen?: Record<string, string>;
  defaultChosen?: Record<string, string>;
  onChosenChange?: (chosen: Record<string, string>) => void;
  /** Run with the chosen fixes (or Run, when clear). */
  onRun?: (chosen: Record<string, string>) => void;
  /** Run with the original settings. */
  onRunAnyway?: () => void;
  /** "Run anyway keeps your original quantity of 100." */
  runAnywayNote?: string;
  titleAs?: "h2" | "h3" | "h4";
  /** Title prefix: "Pre-flight" (default) or "Before the next run". */
  name?: string;
};

export function preflightResult(items: PreflightItem[], chosen: Record<string, string>): PreflightResult {
  const open = items.filter((i) => !chosen[i.id]);
  if (open.some((i) => i.severity === "blocking")) return "blocking";
  if (Object.keys(chosen).length > 0) return "fix-chosen";
  if (open.length > 0) return "warnings";
  return "clear";
}

export function PreflightCheck({ items, checkCount, clearNote, chosen, defaultChosen = {}, onChosenChange, onRun, onRunAnyway, runAnywayNote, titleAs: H = "h3", name = "Pre-flight", className, ...props }: PreflightCheckProps) {
  const [inner, setInner] = React.useState(defaultChosen);
  const picks = chosen ?? inner;
  const setPicks = (next: Record<string, string>) => { setInner(next); onChosenChange?.(next); };
  const result = preflightResult(items, picks);
  const undoRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const fixRefs = React.useRef<Record<string, HTMLButtonElement | null>>({});
  const focusNext = React.useRef<{ to: "undo" | "fix"; id: string } | null>(null);
  const reasonId = React.useId();
  const titleId = React.useId();

  React.useEffect(() => {
    const next = focusNext.current;
    if (!next) return;
    focusNext.current = null;
    // After choosing a fix the buttons are replaced by Undo; after Undo, the first fix comes back.
    (next.to === "undo" ? undoRefs.current[next.id] : fixRefs.current[next.id])?.focus();
  });

  const chosenFixes = items.flatMap((i) => (picks[i.id] ? [i.fixes.find((f) => f.id === picks[i.id])!] : []));
  const nWarn = items.filter((i) => i.severity === "warning" && !picks[i.id]).length;
  const nBlock = items.filter((i) => i.severity === "blocking" && !picks[i.id]).length;
  const title =
    result === "clear" ? `${name} · all ${checkCount} checks passed`
    : result === "fix-chosen" && nWarn === 0 ? `${name} · ${chosenFixes.length} ${chosenFixes.length === 1 ? "fix" : "fixes"} applied`
    : result === "blocking" ? `${name} · ${nBlock} ${nBlock === 1 ? "blocks" : "block"} the run`
    : `${name} · ${nWarn} ${nWarn === 1 ? "warning" : "warnings"}`;
  const runLabel = chosenFixes.length === 1 ? chosenFixes[0].runLabel : `Run with ${chosenFixes.length} fixes`;

  return (
    <section aria-labelledby={titleId} data-result={result} className={cn("font-cs-sans flex min-w-0 flex-col rounded-md bg-surface-raised inset-ring inset-ring-border-card", className)} {...props}>
      <div className="flex items-center gap-cs-2 px-cs-5 pt-cs-4 pb-cs-2">
        <Glyph state="checking" size={16} />
        <H id={titleId} className="flex-1 text-label-m text-text-primary">{title}</H>
        <span className="text-data-xs text-text-tertiary"><span className="font-cs-mono">{checkCount}</span> checks</span>
      </div>
      <div className="px-cs-2">
        {items.length === 0 ? (
          <p className="px-cs-2 text-body-s text-text-secondary">{clearNote ?? "Every check is within limits for this run."}</p>
        ) : (
          <ul className="flex list-none flex-col p-0">
            {items.map((item) => {
              const fix = item.fixes.find((f) => f.id === picks[item.id]);
              return (
                <li key={item.id} data-severity={item.severity} data-fixed={fix ? "" : undefined} className="flex flex-col gap-cs-1-5 p-cs-3">
                  <div className="flex flex-wrap items-baseline gap-x-cs-2">
                    <span className={cn("text-label-m", fix ? "text-text-tertiary" : item.severity === "blocking" ? "text-status-fault-fg" : "text-status-attention-fg")}>
                      {fix ? "Fixed" : item.severity === "blocking" ? "Blocks the run" : "Warning"}
                      <span className="sr-only">: </span>
                    </span>
                    <span className={cn("text-label-m", fix ? "text-text-secondary" : "text-text-primary")}>{item.title}</span>
                  </div>
                  {fix ? (
                    <>
                      <p className="text-body-s text-pretty text-text-secondary"><MonoNumbers text={fix.appliedDetail} /></p>
                      <div>
                        <Button
                          ref={(el) => { undoRefs.current[item.id] = el; }}
                          variant="ghost"
                          size="sm"
                          label="Undo"
                          aria-label={`Undo: ${fix.label}`}
                          onClick={() => { const next = { ...picks }; delete next[item.id]; focusNext.current = { to: "fix", id: item.id }; setPicks(next); }}
                        />
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="text-body-s text-pretty text-text-secondary"><MonoNumbers text={item.detail} /></p>
                      <div className="flex flex-wrap gap-cs-2">
                        {item.fixes.map((f, i) => (
                          <Button
                            key={f.id}
                            ref={i === 0 ? (el) => { fixRefs.current[item.id] = el; } : undefined}
                            variant="secondary"
                            size="sm"
                            label={f.label}
                            onClick={() => { focusNext.current = { to: "undo", id: item.id }; setPicks({ ...picks, [item.id]: f.id }); }}
                          />
                        ))}
                      </div>
                      {item.fixes.some((f) => f.math) ? <p className="text-body-s text-pretty text-text-secondary">{item.fixes.filter((f) => f.math).map((f) => <React.Fragment key={f.id}>{f.label}: <MonoNumbers text={f.math!} />{" "}</React.Fragment>)}</p> : null}
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <div className={cn("flex flex-wrap items-center gap-cs-2 px-cs-5 pb-cs-4 [&>[data-variant=ghost]:first-child]:-ml-cs-4", items.length ? "pt-cs-1" : "pt-cs-4")}>
        {result === "clear" ? <Button variant="primary" label="Run" onClick={() => onRun?.(picks)} /> : null}
        {result === "fix-chosen" ? <Button variant="primary" label={runLabel} onClick={() => onRun?.(picks)} /> : null}
        {result === "warnings" || result === "fix-chosen" ? <Button variant="ghost" label="Run anyway" aria-describedby={reasonId} onClick={() => onRunAnyway?.()} /> : null}
        {result !== "clear" ? (
          <p id={reasonId} className={cn("text-caption text-pretty", result === "blocking" ? "text-text-secondary" : "text-text-tertiary")}>
            {result === "blocking" ? "Choose a fix above to run. These settings can’t run." : result === "warnings" ? "Choose a fix above to run with it, or run with your current settings." : runAnywayNote ?? "Run anyway keeps your original settings."}
          </p>
        ) : null}
      </div>
    </section>
  );
}

/** Numbers in Geist Mono inside plain-words maths. */
export function MonoNumbers({ text }: { text: string }) {
  const parts = text.split(/([−+]?\$?\d(?:[\d,]*\d)?(?:\.\d+)?%?)/g);
  return <>{parts.map((p, i) => (i % 2 ? <span key={i} className="font-cs-mono text-data-s">{p}</span> : p))}</>;
}
