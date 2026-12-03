"use client";

import * as React from "react";
import { Check, ChevronDown, ChevronRight, Copy, LoaderCircle } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { DECISION, ROLE_TEXT } from "@/registry/countersign/lib/decision";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { IconButton } from "@/registry/countersign/ui/button";
import { Tabs, TabsList, Tab, TabsPanel } from "@/registry/countersign/ui/tabs";

/*
 * Tool-call card. Figma: Trust › Tool-call card (33:390; state collapsed | expanded | raw | error | running),
 * Code block (33:261; code).
 * One tool call: input, output, timing, status and the raw JSON one click away. JSON is never syntax-coloured:
 * colour is reserved for states. Executed isn't shown until the tool returns.
 *
 * Figma `state` maps to code like this: collapsed / expanded = `expanded`; raw = the Raw JSON tab;
 * error = `status="not-executed"` (or "unavailable") with `error`; running = `status="running"`.
 */

export type ToolCallStatus = "proposed" | "running" | "executed" | "not-executed" | "unavailable";

export function CodeBlock({ code, label, className }: { code: string; label?: string; className?: string }) {
  return (
    <pre tabIndex={0} aria-label={label} className={cn("max-h-80 min-w-0 overflow-auto rounded-sm bg-surface-inset p-cs-3 text-code-m font-mono whitespace-pre-wrap [overflow-wrap:anywhere] text-text-primary shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]", focusRing, className)}>
      <code>{code}</code>
    </pre>
  );
}

export type ToolCallCardProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /** "refunds.issue". Mono. */
  tool: string;
  status: ToolCallStatus;
  /** "840 ms", or "1.2 s so far" while running. */
  timing?: string;
  input?: unknown;
  output?: unknown;
  /** The error payload for not-executed / unavailable. */
  error?: unknown;
  /** "Approved, but it didn't run: the card on file expired. Ask the customer for another payment method, then retry." */
  explanation?: React.ReactNode;
  /** "started 14:05:12.180 · finished 14:05:13.020 · 840 ms". */
  meta?: string;
  /** The full raw record for the Raw JSON tab (defaults to { tool, input, output | error }). */
  raw?: unknown;
  actions?: React.ReactNode;
  expanded?: boolean;
  defaultExpanded?: boolean;
  onExpandedChange?: (expanded: boolean) => void;
  /** Running: what it's waiting for. */
  runningNote?: React.ReactNode;
};

const json = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v, null, 2));

export function ToolCallCard({ tool, status, timing, input, output, error, explanation, meta, raw, actions, expanded, defaultExpanded = false, onExpandedChange, runningNote, className, ...props }: ToolCallCardProps) {
  const [open, setOpenState] = React.useState(defaultExpanded);
  const isOpen = expanded ?? open;
  const setOpen = (v: boolean) => { setOpenState(v); onExpandedChange?.(v); };
  const [copied, setCopied] = React.useState(false);
  const bodyId = React.useId();
  const failed = status === "not-executed" || status === "unavailable";
  const rawRecord = raw ?? { tool, status, input, ...(failed ? { error } : { output }) };
  const statusLabel = status === "running" ? "Running" : DECISION[status].label;

  const copy = async () => {
    try { await navigator.clipboard?.writeText(JSON.stringify(rawRecord)); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { /* clipboard unavailable */ }
  };

  return (
    <div role="group" aria-label={`Tool call ${tool}, ${statusLabel}`} data-status={status} className={cn("flex min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]", className)} {...props}>
      <div className="flex min-h-6 items-center gap-cs-2">
        <button
          type="button"
          aria-expanded={isOpen}
          aria-controls={bodyId}
          onClick={() => setOpen(!isOpen)}
          className={cn("-ml-cs-1 flex min-h-6 min-w-0 flex-1 items-center gap-cs-2 rounded-sm px-cs-1 text-left", focusRing)}
        >
          {isOpen ? <ChevronDown aria-hidden="true" className="size-4 shrink-0 text-text-secondary" strokeWidth={1.5} absoluteStrokeWidth /> : <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-text-secondary" strokeWidth={1.5} absoluteStrokeWidth />}
          <span className="text-data-s font-mono text-text-primary">{tool}</span>
          <span className="flex min-w-0 flex-1 items-center gap-cs-1">
            {status === "running" ? (
              <LoaderCircle aria-hidden="true" className="size-4 animate-spin text-text-secondary reduce-motion:animate-none" strokeWidth={1.5} absoluteStrokeWidth />
            ) : (
              <Glyph state={status} size={12} />
            )}
            <span className={cn("truncate text-label-s", status === "running" ? "text-text-secondary" : ROLE_TEXT[DECISION[status].role])}>{statusLabel}</span>
          </span>
          {timing ? <span className="text-data-xs font-mono text-text-tertiary">{timing}</span> : null}
        </button>
        <IconButton size="sm" icon={copied ? Check : Copy} aria-label={copied ? "Copied raw JSON" : `Copy raw JSON of ${tool}`} onClick={copy} />
      </div>

      <div id={bodyId} hidden={!isOpen} className="flex min-w-0 flex-col gap-cs-3">
        {status === "running" ? (
          <p className="text-body-s text-text-secondary">{runningNote ?? <>Waiting for {tool} to return. Nothing is shown as done until it does.</>}</p>
        ) : (
          <Tabs defaultValue="formatted">
            <TabsList aria-label={`${tool} record`}>
              <Tab value="formatted" label="Formatted" />
              <Tab value="raw" label="Raw JSON" />
            </TabsList>
            <TabsPanel value="formatted" className="flex flex-col gap-cs-3">
              {input !== undefined ? (
                <div className="flex flex-col gap-cs-1-5">
                  <span className="text-label-s text-text-secondary">Input</span>
                  <CodeBlock code={json(input)} label={`${tool} input`} />
                </div>
              ) : null}
              {failed && error !== undefined ? (
                <div className="flex flex-col gap-cs-1-5">
                  <span className={cn("text-label-s", ROLE_TEXT[DECISION[status].role])}>Output · error</span>
                  <CodeBlock code={json(error)} label={`${tool} error output`} />
                </div>
              ) : output !== undefined ? (
                <div className="flex flex-col gap-cs-1-5">
                  <span className="text-label-s text-text-secondary">Output</span>
                  <CodeBlock code={json(output)} label={`${tool} output`} />
                </div>
              ) : null}
            </TabsPanel>
            <TabsPanel value="raw">
              <CodeBlock code={JSON.stringify(rawRecord)} label={`${tool} raw JSON`} />
            </TabsPanel>
          </Tabs>
        )}
        {explanation ? <p className="text-body-s text-text-primary">{explanation}</p> : null}
        {actions ? <div className="flex flex-wrap gap-cs-2">{actions}</div> : null}
        {meta ? <p className="text-data-2xs font-mono text-text-tertiary [overflow-wrap:anywhere]">{meta}</p> : null}
      </div>
    </div>
  );
}
