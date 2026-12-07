import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";

/*
 * Explanation card. Figma: Trust › Explanation card (32:350; outcome rejected | approved | unavailable),
 * Rule cell (32:204; tone neutral | over | under), Rule check row (32:217; result passed | failed |
 * not-checked × layout inline | stacked).
 * Why a decision came out the way it did: rule, limit, actual, margin, then every rule in order. Rules that
 * didn't run are listed as Not checked, so nothing implies they passed. Unavailable has no rules: the type
 * doesn't accept cells or checks for it, so it can never look like a rejection.
 * Cells wrap 2 × 2 under 600 px; rule rows stack under 480 px (container queries).
 */

export type RuleCellData = { value: string; sub?: string };
export type RuleCheck = { name: string; detail: string; result: "passed" | "failed" | "not-checked" };

type Common = Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> & {
  /** "Step 177 · SELL 100 ORBT at $104.69". Mono. */
  subject: string;
  time: string;
  note?: React.ReactNode;
  actions?: React.ReactNode;
  qualifier?: React.ComponentProps<typeof DecisionBadge>["qualifier"];
  titleAs?: "h2" | "h3" | "h4";
};

export type ExplanationCardProps =
  | (Common & {
      outcome: "rejected" | "approved";
      /** "Rejected by Risk check · Max trade size". */
      title: string;
      cells: { rule: RuleCellData; limit: RuleCellData; actual: RuleCellData; margin: RuleCellData & { tone: "over" | "under" } };
      checks: RuleCheck[];
    })
  | (Common & {
      outcome: "unavailable";
      /** "No decision. Risk check didn't respond within 10 s, so nothing ran. This isn't a rejection." */
      explanation: string;
      cells?: never;
      checks?: never;
    });

export function RuleCell({ label, value, sub, tone = "neutral", mono = true }: { label: string; value: string; sub?: string; tone?: "neutral" | "over" | "under"; mono?: boolean }) {
  return (
    <div data-tone={tone} className="font-cs-sans flex min-w-0 flex-col gap-cs-1 p-cs-3 shadow-[inset_-1px_0_0_var(--cs-border-subtle),inset_0_-1px_0_var(--cs-border-subtle)]">
      <dt className="text-label-s text-text-tertiary">{label}</dt>
      <dd className="contents">
        <span className={cn("break-words", mono ? "text-metric-l font-cs-mono" : "text-data-m font-cs-mono", tone === "over" ? "text-status-negative-fg" : "text-text-primary")}>{value}</span>
        {sub ? <span className="text-data-xs font-cs-mono text-text-tertiary"><span className="sr-only">, </span>{sub}</span> : null}
      </dd>
    </div>
  );
}

const RESULT: Record<RuleCheck["result"], { word: string; cls: string }> = {
  passed: { word: "Passed", cls: "text-text-secondary" },
  failed: { word: "Failed", cls: "text-status-negative-fg" },
  "not-checked": { word: "Not checked", cls: "text-text-tertiary" },
};

export function RuleCheckRow({ name, detail, result }: RuleCheck) {
  const r = RESULT[result];
  return (
    <li data-result={result} className="font-cs-sans grid grid-cols-[1fr_auto] items-center gap-x-cs-3 gap-y-cs-1 py-cs-2 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] @[480px]:grid-cols-[120px_1fr_auto]">
      <span className="text-label-s text-text-primary">{name}</span>
      <span className="col-span-2 row-start-2 text-data-xs font-cs-mono text-text-secondary @[480px]:col-span-1 @[480px]:row-start-1 @[480px]:col-start-2"><span className="sr-only">, </span>{detail}</span>
      <span className={cn("col-start-2 row-start-1 text-tag font-cs-mono uppercase @[480px]:col-start-3", r.cls)}><span className="sr-only">, </span>{r.word}</span>
    </li>
  );
}

export function ExplanationCard(props: ExplanationCardProps) {
  const { outcome, subject, time, note, actions, qualifier, titleAs: H = "h3", className, ...rest } = props;
  const titleId = React.useId();
  const domProps = { ...rest } as Record<string, unknown>;
  for (const k of ["title", "cells", "checks", "explanation"]) delete domProps[k];
  return (
    <section
      aria-labelledby={titleId}
      data-outcome={outcome}
      className={cn("font-cs-sans @container flex min-w-0 flex-col gap-cs-4 rounded-md bg-surface-raised p-panel-pad inset-ring inset-ring-border-subtle shadow-raised", className)}
      {...(domProps as React.HTMLAttributes<HTMLElement>)}
    >
      <div className="flex flex-wrap items-center gap-cs-2">
        <DecisionBadge state={outcome} qualifier={qualifier} />
        <span className="min-w-0 flex-1 text-data-s font-cs-mono text-text-secondary">{subject}</span>
        <span className="text-data-xs font-cs-mono text-text-tertiary">{time}</span>
      </div>
      {props.outcome === "unavailable" ? (
        <p id={titleId} className="text-body-l text-text-primary">{props.explanation}</p>
      ) : (
        <>
          <H id={titleId} className="text-heading-3 text-text-primary">{props.title}</H>
          <dl className="grid grid-cols-2 overflow-hidden rounded-sm bg-surface-inset inset-ring inset-ring-border-subtle @[600px]:grid-cols-4">
            <RuleCell label="Rule" value={props.cells.rule.value} sub={props.cells.rule.sub} mono={false} />
            <RuleCell label="Limit" {...props.cells.limit} />
            <RuleCell label="Actual" {...props.cells.actual} />
            <RuleCell label="Margin" value={props.cells.margin.value} sub={props.cells.margin.sub} tone={props.cells.margin.tone} />
          </dl>
          <ol aria-label="Rules, in the order they ran" className="flex list-none flex-col p-0">
            {props.checks.map((c) => <RuleCheckRow key={c.name} {...c} />)}
          </ol>
        </>
      )}
      {note ? <p className={cn(outcome === "rejected" ? "text-body-s text-text-secondary" : "text-caption text-text-tertiary")}>{note}</p> : null}
      {actions ? <div className="flex flex-wrap gap-cs-2 [&>[data-variant=ghost]:first-child]:-ml-cs-4">{actions}</div> : null}
    </section>
  );
}
