"use client";

import * as React from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { cn, focusRing, mixed } from "@/registry/countersign/lib/utils";
import { DECISION, ROLE_TEXT, type DecisionState, type HumanActor } from "@/registry/countersign/lib/decision";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { Badge } from "@/registry/countersign/ui/badge";
import { Button } from "@/registry/countersign/ui/button";
import { StrokeMark } from "@/registry/countersign/ui/countersign-stroke";

/*
 * Decision timeline / audit trail. Figma: Trust › Decision timeline (46:1182; streaming false | true,
 * showRunControls), Timeline row (31:295; state × selected, showLine), Timeline row · special (31:335;
 * kind countersigned | override | grouped | show-more).
 *
 * Every step in order with its state, actor and time. Nothing happens off the record.
 * - Keyboard: rows are one tab stop; ↑/↓ move, Home/End jump, Enter/Space select (or expand a grouped row).
 * - Motion: an entry appended while you watch draws the audit line to it (420 ms, easing/enter), then its
 *   glyph appears and its text fades in. While streaming, a new row rises 8 px and fades in with a short
 *   accent wash. A burst draws only the last line. Reduced motion: everything appears in place.
 * - While streaming, the list never reflows under the reader: with focus or the pointer inside it, new rows
 *   queue behind an "{n} new decisions" button.
 * - Screen readers: a polite live region announces new entries; while streaming it's throttled to one
 *   summary every 4 s so a fast run doesn't flood.
 * - Countersigned and override rows take `signedBy: HumanActor`: an automated approval can't be countersigned.
 */

type Base = {
  id: string;
  /** "max trade size · $10,469 against $10,000" (rule · limit · actual). */
  summary?: string;
  /** Who acted: "Risk check", "Sam Reyes". */
  actor?: string;
  time?: string;
  /** Replaces "actor · time" (e.g. "expires in 28 min"). */
  meta?: string;
  amount?: string;
};

export type DecisionEntry = Base & { kind?: "decision"; state: DecisionState; label?: string; trade?: "buy" | "sell" };
export type CountersignedEntry = Base & { kind: "countersigned"; state?: "approved" | "edited"; signedBy: HumanActor; label?: string };
export type OverrideEntry = Base & {
  kind: "override";
  signedBy: HumanActor;
  /** Who rejected it: "Risk check". */
  overriddenActor: string;
  /** The original rejection, kept: "Rejected by Risk check · max trade size · $10,469 against $10,000". */
  original: string;
  reason: string;
};
export type GroupedEntry = Base & {
  kind: "grouped";
  state: DecisionState;
  /** "steps 88–96". */
  range: string;
  entries: DecisionEntry[];
};
export type TimelineEntry = DecisionEntry | CountersignedEntry | OverrideEntry | GroupedEntry;

export type DecisionTimelineProps = Omit<React.HTMLAttributes<HTMLElement>, "children" | "title" | "onSelect"> & {
  title?: string;
  entries: TimelineEntry[];
  /** Header count, "7 of 19". Keep it equal to the visible entries. */
  count?: string;
  /** Figma `streaming`: a live run. */
  streaming?: boolean;
  /** Figma `showRunControls`: pulse, Cancel and progress in the header. Hide them when a Run status banner is on screen. */
  showRunControls?: boolean;
  run?: { current: number; total: number; onCancel?: () => void };
  selectedId?: string;
  /** Rows become selectable buttons. */
  onSelect?: (entry: TimelineEntry) => void;
  /** Figma show-more row: "Show 12 more" · "older entries". */
  showMore?: { label: string; meta?: string; onClick: () => void };
  /** Draw entries added after mount (audit line or streaming arrival). Default true. */
  animateNew?: boolean;
  titleAs?: "h2" | "h3" | "h4";
  /** id of the entry whose countersign stroke should draw now (a signature that just happened). */
  drawSignatureFor?: string;
};

// ---------- labels ----------

function entryLabel(e: TimelineEntry): string {
  if (e.kind === "countersigned") return e.label ?? `${e.state === "edited" ? "Edited before running" : "Approved"} by ${e.signedBy.name}`;
  if (e.kind === "override") return `Approved by ${e.signedBy.name}, overriding ${e.overriddenActor}`;
  if (e.kind === "grouped") return `${DECISION[e.state].label} · ${e.range} (${e.entries.length})`;
  if (e.state === "executed" && e.trade) return e.label ?? (e.trade === "buy" ? "Bought" : "Sold");
  return e.label ?? DECISION[e.state].label;
}
const metaOf = (e: Base) => e.meta ?? [e.actor, e.time].filter(Boolean).join(" · ");

export function entryAnnouncement(e: TimelineEntry): string {
  if (e.kind === "override") return `${entryLabel(e)}'s rejection. Original: ${e.original}. Reason: ${e.reason}. Countersigned by ${e.signedBy.name}${e.time ? `, ${e.time}` : ""}.`;
  if (e.kind === "countersigned") return `${entryLabel(e)}, countersigned by ${e.signedBy.name}${e.time ? `, ${e.time}` : ""}.`;
  return [entryLabel(e), e.summary, metaOf(e), e.amount].filter(Boolean).join(", ");
}

const stateOf = (e: TimelineEntry): DecisionState => (e.kind === "countersigned" ? e.state ?? "approved" : e.kind === "override" ? "approved" : e.state);
const glyphOf = (e: TimelineEntry) => (e.kind !== "countersigned" && e.kind !== "override" && e.kind !== "grouped" && e.state === "executed" && e.trade ? (e.trade === "buy" ? "executed-buy" : "executed-sell") : stateOf(e));

// ---------- row ----------

type RowMotion = { growLine?: "down" | "up"; appear?: boolean; arrive?: boolean };

export function TimelineRow({ entry, line = true, selected = false, motion, drawSignature = false, expanded, indent = false }: { entry: TimelineEntry; line?: boolean; selected?: boolean; motion?: RowMotion; drawSignature?: boolean; expanded?: boolean; indent?: boolean }) {
  const state = stateOf(entry);
  const label = entryLabel(entry);
  const delayed = motion?.appear ? "animate-[cs-fade-in_var(--cs-motion-duration-fast)_var(--cs-motion-easing-standard)_var(--cs-motion-duration-audit-line)_both] reduce-motion:animate-none" : "";
  const glyphAppear = motion?.appear ? "animate-[cs-fade-in_1ms_linear_var(--cs-motion-duration-audit-line)_both] reduce-motion:animate-none" : "";
  return (
    <div
      data-state={state}
      data-kind={entry.kind ?? "decision"}
      data-selected={selected || undefined}
      className={cn(
        "font-cs-sans grid w-full grid-cols-[16px_minmax(0,1fr)_auto] gap-x-cs-3 rounded-sm px-[calc(var(--cs-density-panel-pad)-6px)] pt-cs-2 text-left",
        indent && "pl-[calc(var(--cs-density-panel-pad)+22px)]",
        selected && "relative bg-surface-selected before:absolute before:top-cs-2 before:left-0 before:h-4 before:w-0.5 before:rounded-full before:bg-accent-focus-ring",
        motion?.arrive && "animate-[cs-row-arrive_var(--cs-motion-duration-stream)_var(--cs-motion-easing-enter)_both,cs-wash-out_960ms_linear_var(--cs-motion-duration-stream)_both] reduce-motion:animate-none",
      )}
    >
      <span aria-hidden="true" className="flex flex-col items-center gap-cs-1">
        <Glyph state={glyphOf(entry)} size={16} className={glyphAppear} />
        {line ? <span data-audit-line={motion?.growLine ? "draw" : ""} className={cn("w-px flex-1 bg-border-default", motion?.growLine && "animate-[cs-line-grow_var(--cs-motion-duration-audit-line)_var(--cs-motion-easing-enter)_both] reduce-motion:animate-none", motion?.growLine === "up" ? "origin-bottom" : "origin-top")} /> : null}
      </span>
      <span className={cn("flex min-w-0 flex-col pb-cs-3", entry.kind === "countersigned" || entry.kind === "override" ? "gap-cs-1" : "gap-cs-0-5", delayed)}>
        {entry.kind === "override" ? (
          <>
            <span className="flex items-start gap-cs-1-5">
              {/* The original rejection stays visible, ghosted: no status colour, 12 px. */}
              <span className="mt-0.5 flex shrink-0 items-center gap-cs-1" aria-hidden="true">
                <Glyph state="rejected" size={12} className="text-text-tertiary" />
                <ChevronRight className="size-3 text-text-secondary" strokeWidth={1.5} absoluteStrokeWidth />
              </span>
              <span className={cn("text-label-s", ROLE_TEXT.positive)}>{label}<Comma /></span>
            </span>
            <span><Badge size="sm" label={`Overridden · ${entry.signedBy.name}`} className={selected ? "bg-action-secondary-hover" : undefined} /><Comma /></span>
            <span className="text-body-s text-text-tertiary">Original: {entry.original}<Comma /></span>
            <span className="text-body-s text-text-secondary">Reason: {entry.reason}<Comma /></span>
            <StrokeMark draw={drawSignature} />
            <span className="text-data-xs text-text-tertiary">{mixed(`countersigned${entry.time ? ` · ${entry.time}` : ""}`)}<Comma when={!!entry.amount} /></span>
          </>
        ) : entry.kind === "countersigned" ? (
          <>
            <span className={cn("text-label-s", ROLE_TEXT.positive)}>{label}<Comma /></span>
            {entry.summary ? <span className="text-body-s text-pretty text-text-secondary">{entry.summary}<Comma /></span> : null}
            <StrokeMark draw={drawSignature} />
            <span className="text-data-xs text-text-tertiary">{mixed(`countersigned${entry.time ? ` · ${entry.time}` : ""}`)}<Comma when={!!entry.amount} /></span>
          </>
        ) : (
          <>
            <span className={cn("text-label-s", ROLE_TEXT[DECISION[state].role])}>{label}<Comma when={!!(entry.summary || metaOf(entry) || entry.amount || entry.kind === "grouped")} /></span>
            {entry.summary ? <span className="text-body-s text-pretty text-text-secondary">{entry.summary}<Comma when={!!(metaOf(entry) || entry.amount || entry.kind === "grouped")} /></span> : null}
            {metaOf(entry) ? <span className="text-data-xs text-pretty text-text-tertiary">{mixed(metaOf(entry))}<Comma when={!!(entry.amount || entry.kind === "grouped")} /></span> : null}
            {entry.kind === "grouped" ? (
              <span className="flex items-center gap-cs-1 text-label-s text-text-primary">
                
                {expanded ? <ChevronDown aria-hidden="true" className="size-4 text-text-secondary" strokeWidth={1.5} absoluteStrokeWidth /> : <ChevronRight aria-hidden="true" className="size-4 text-text-secondary" strokeWidth={1.5} absoluteStrokeWidth />}
                {expanded ? `Hide the ${entry.entries.length} steps` : `Show the ${entry.entries.length} steps`}
              </span>
            ) : null}
          </>
        )}
      </span>
      <span className="text-data-xs text-text-secondary">{mixed(entry.amount)}</span>
    </div>
  );
}

/**
 * A comma for screen readers at the end of a part that's followed by another, so the row's name reads like
 * a sentence ("Rejected, max trade size · …, Risk check · 14:04:31, $10,469") and still matches its visible
 * text (WCAG 2.5.3). Parts are block-level, so the browser adds the space.
 */
function Comma({ when = true }: { when?: boolean }) {
  return when ? <span className="sr-only">, </span> : null;
}

// ---------- timeline ----------

export function DecisionTimeline({
  title = "Decision timeline", entries, count, streaming = false, showRunControls = true, run, selectedId, onSelect, showMore, animateNew = true, titleAs: H = "h3", drawSignatureFor, className, ...props
}: DecisionTimelineProps) {
  const titleId = React.useId();
  const listRef = React.useRef<HTMLOListElement>(null);
  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});
  const [live, setLive] = React.useState("");

  // Which ids have been seen, so entries added later animate and are announced.
  const seen = React.useRef<Set<string> | null>(null);
  if (seen.current === null) seen.current = new Set(entries.map((e) => e.id));
  const [fresh, setFresh] = React.useState<{ line?: string; lineDir?: "down" | "up"; appear?: string; arrive: string[] }>({ arrive: [] });

  // Streaming queue: while the reader is inside the list, new rows wait behind a button.
  const [inside, setInside] = React.useState({ pointer: false, focus: false });
  const [frozen, setFrozen] = React.useState<string[] | null>(null);
  const engaged = streaming && (inside.pointer || inside.focus);
  if (engaged && frozen === null) setFrozen(entries.map((e) => e.id));
  if (!engaged && frozen !== null) setFrozen(null);
  const shown = React.useMemo(() => (frozen ? entries.filter((e) => frozen.includes(e.id)) : entries), [entries, frozen]);
  const queued = frozen ? entries.filter((e) => !frozen.includes(e.id)) : [];

  const pendingAnnounce = React.useRef<TimelineEntry[]>([]);
  const lastAnnounce = React.useRef(0);
  const timer = React.useRef<number | null>(null);
  React.useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  React.useEffect(() => {
    const known = seen.current!;
    const added = shown.filter((e) => !known.has(e.id));
    if (!added.length) return;
    for (const e of added) known.add(e.id);
    if (animateNew) {
      if (streaming) setFresh({ arrive: added.map((e) => e.id) });
      else {
        // Appended (oldest first): the previous row's connector draws down to the new entry.
        // Prepended (newest first): the new entry's connector draws up from the previous entry.
        const newest = shown.findIndex((e) => e.id === added[0].id) === 0 ? added[0] : added[added.length - 1];
        const idx = shown.findIndex((e) => e.id === newest.id);
        if (idx === 0 && shown.length > 1) setFresh({ line: newest.id, lineDir: "up", appear: newest.id, arrive: [] });
        else setFresh({ line: idx > 0 ? shown[idx - 1].id : undefined, lineDir: "down", appear: newest.id, arrive: [] });
      }
    }
    if (!streaming) { setLive(entryAnnouncement(shown.findIndex((e) => e.id === added[0].id) === 0 ? added[0] : added[added.length - 1])); return; }
    // Streaming: one summary at most every 4 s.
    pendingAnnounce.current.push(...added);
    const flush = () => {
      timer.current = null;
      const batch = pendingAnnounce.current;
      if (!batch.length) return;
      pendingAnnounce.current = [];
      lastAnnounce.current = Date.now();
      const latest = batch[batch.length - 1];
      setLive(batch.length === 1 ? entryAnnouncement(latest) : `${batch.length} new decisions. Latest: ${entryAnnouncement(latest)}`);
    };
    if (timer.current) return;
    const wait = 4000 - (Date.now() - lastAnnounce.current);
    if (wait <= 0) flush();
    else timer.current = window.setTimeout(flush, wait);
  }, [shown, streaming, animateNew]);

  // Roving focus across the row buttons (and grouped/show-more buttons).
  const [activeId, setActiveId] = React.useState<string | null>(null);
  const onKeyDown = (ev: React.KeyboardEvent) => {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-timeline-item]") ?? []);
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (i < 0) return;
    const go = (n: number) => { ev.preventDefault(); const t = items[Math.max(0, Math.min(items.length - 1, n))]; t.focus(); setActiveId(t.dataset.timelineItem!); };
    if (ev.key === "ArrowDown") go(i + 1);
    else if (ev.key === "ArrowUp") go(i - 1);
    else if (ev.key === "Home") go(0);
    else if (ev.key === "End") go(items.length - 1);
  };

  const flat: { entry: TimelineEntry; indent: boolean; parent?: string }[] = [];
  for (const e of shown) {
    flat.push({ entry: e, indent: false });
    if (e.kind === "grouped" && expanded[e.id]) for (const c of e.entries) flat.push({ entry: c, indent: true, parent: e.id });
  }
  const focusables = [...flat.map((f) => f.entry.id), ...(showMore ? ["__more"] : [])];
  const tabStop = activeId && focusables.includes(activeId) ? activeId : selectedId && focusables.includes(selectedId) ? selectedId : focusables[0];
  const interactive = Boolean(onSelect);

  return (
    <section
      aria-labelledby={titleId}
      data-streaming={streaming || undefined}
      className={cn("font-cs-sans flex min-w-0 flex-col overflow-hidden rounded-md bg-surface-raised inset-ring inset-ring-border-card", className)}
      {...props}
    >
      <div className="flex items-center gap-cs-2 px-panel-pad pt-cs-4 pb-cs-2">
        {streaming && showRunControls ? <Glyph state="running" size={16} live /> : null}
        <H id={titleId} className="min-w-0 flex-1 text-heading-4 text-text-primary">
          {streaming && run && showRunControls ? `Streaming · step ${run.current} of ${run.total}` : title}
        </H>
        {streaming && showRunControls && run?.onCancel ? <Button variant="secondary" size="sm" label="Cancel" aria-label="Cancel the run" onClick={run.onCancel} /> : count ? <span className="text-data-xs text-text-tertiary">{mixed(count)}</span> : null}
      </div>
      {streaming && showRunControls && run ? (
        <div className="px-panel-pad pb-cs-2">
          <div role="progressbar" aria-label="Run progress" aria-valuemin={0} aria-valuemax={run.total} aria-valuenow={run.current} aria-valuetext={`step ${run.current} of ${run.total}`} className="h-1 overflow-hidden rounded-full bg-border-default">
            <div className="h-full rounded-full bg-text-secondary" style={{ width: `${Math.min(100, (run.current / run.total) * 100)}%` }} />
          </div>
        </div>
      ) : null}
      {queued.length > 0 ? (
        <div className="px-panel-pad pb-cs-2">
          <button type="button" onClick={() => setFrozen(entries.map((e) => e.id))} className={cn("flex w-full items-center gap-cs-2 rounded-sm py-cs-1 text-left", focusRing)}>
            <span className="text-label-m text-accent-text">{queued.length} new {queued.length === 1 ? "decision" : "decisions"}</span>
            <span className="text-data-xs text-text-tertiary">arrived while you were reading</span>
          </button>
        </div>
      ) : null}
      <ol
        ref={listRef}
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        onPointerEnter={() => setInside((s) => ({ ...s, pointer: true }))}
        onPointerLeave={() => setInside((s) => ({ ...s, pointer: false }))}
        onFocus={() => setInside((s) => ({ ...s, focus: true }))}
        onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setInside((s) => ({ ...s, focus: false })); }}
        className="flex list-none flex-col p-0"
      >
        {flat.map(({ entry, indent }, i) => {
          const last = i === flat.length - 1;
          const motion: RowMotion = { growLine: fresh.line === entry.id ? fresh.lineDir : undefined, appear: fresh.appear === entry.id, arrive: fresh.arrive.includes(entry.id) };
          const row = <TimelineRow entry={entry} line={!last} selected={selectedId === entry.id} motion={motion} drawSignature={drawSignatureFor === entry.id} expanded={expanded[entry.id]} indent={indent} />;
          const isGroup = entry.kind === "grouped";
          const focusProps = { "data-timeline-item": entry.id, tabIndex: tabStop === entry.id ? 0 : -1, onFocus: () => setActiveId(entry.id) };
          return (
            <li key={entry.id} className="flex px-cs-1-5">
              {isGroup ? (
                <button type="button" {...focusProps} aria-expanded={!!expanded[entry.id]} onClick={() => setExpanded((x) => ({ ...x, [entry.id]: !x[entry.id] }))} className={cn("flex w-full rounded-sm hover:bg-surface-hover", focusRing, "focus-visible:-outline-offset-2")}>
                  {row}
                </button>
              ) : interactive ? (
                <button type="button" {...focusProps} aria-current={selectedId === entry.id ? "true" : undefined} onClick={() => onSelect?.(entry)} className={cn("flex w-full rounded-sm", selectedId !== entry.id && "hover:bg-surface-hover", focusRing, "focus-visible:-outline-offset-2")}>
                  {row}
                </button>
              ) : (
                <div {...focusProps} role="group" className={cn("flex w-full", focusRing, "focus-visible:-outline-offset-2")}>{row}</div>
              )}
            </li>
          );
        })}
        {showMore ? (
          <li className="flex px-cs-1-5 pb-cs-1-5">
            <button type="button" data-timeline-item="__more" tabIndex={tabStop === "__more" ? 0 : -1} onFocus={() => setActiveId("__more")} onClick={showMore.onClick} className={cn("flex w-full items-center gap-cs-2 rounded-sm px-[calc(var(--cs-density-panel-pad)-6px)] py-cs-2 text-left hover:bg-surface-hover", focusRing, "focus-visible:-outline-offset-2")}>
              <span className="text-label-m text-accent-text">{showMore.label}</span>
              {showMore.meta ? <span className="text-data-xs text-text-tertiary">{mixed(showMore.meta)}</span> : null}
            </button>
          </li>
        ) : null}
      </ol>
      <span role="status" aria-live="polite" className="sr-only">{live}</span>
    </section>
  );
}
