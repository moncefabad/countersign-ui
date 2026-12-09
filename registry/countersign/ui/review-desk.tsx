"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn, focusRing, mixed, stateTransition } from "@/registry/countersign/lib/utils";
import { DECISION, type AnyDecisionState } from "@/registry/countersign/lib/decision";
import type { HistoryItem, ReviewView } from "@/registry/countersign/lib/review";
import { totalOf, type GroupView } from "@/registry/countersign/lib/review-group";
import { Button } from "@/registry/countersign/ui/button";
import { Switch } from "@/registry/countersign/ui/checkbox";
import { Dialog, DialogClose } from "@/registry/countersign/ui/dialog";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { SignOffHistory } from "@/registry/countersign/ui/sign-off-panel";

const slot = { asChild: true } as const; // spread, not a prop: see ui/dialog

/*
 * Review desk. Figma: Trust › Review desk. The queue, the review and its history, in one block. It works with any panel:
 * `renderItem` draws the review.
 *
 * - The counts are requests, not rows. A group's row counts every request in it, including the ones set apart, so
 *   deciding a group never makes the number go up when those get rows of their own.
 * - Nothing moves by itself. Rows keep their place until the person asks: new requests wait behind "Show 2 new", and a
 *   decided request stays on screen until they press Next. Next sits in the header, where no Approve button ever is.
 * - The queue never gives away a key fact: deskRequest() and deskGroup() only use the title, the agent and the amount.
 * - Phones: the list, then the review, then back to the same place. The browser's Back button works.
 * - Offline, or during an outage, people can read but not approve, and nothing is kept to send later.
 * - A double press that opens a request never decides on it: the second press is ignored when it lands on the same spot
 *   within half a second and the screen changed in between. Nobody has to wait for anything.
 * - Shortcuts only move focus. They can be turned off, and no key approves anything.
 */

export type DeskFilter = "review" | "waiting" | "done";
export type DeskItem = {
  id: string; title: string; note?: string; amount?: string; state: AnyDecisionState; filter: DeskFilter;
  /** Part of an open group: no row of its own, but it can be opened from the group. */ hidden?: boolean;
  /** New in 0.4. How many requests this row stands for (a group: all of them). The counts add these up. Default 1. */ count?: number;
};

/** A row for one request. The amount is left out when it's the answer to the key fact. */
export function deskRequest(v: ReviewView): DeskItem {
  const k = v.content.keyFact, amount = v.content.amount && totalOf([v.content]);
  const key = amount && k && [...k.choices.filter((c) => c.value === k.value).map((c) => c.label), ...v.content.facts.filter((f) => f.key).map((f) => f.value)].some((x) => x.includes(amount));
  const open = v.state === "needs-review";
  return { id: v.id, title: v.content.title, note: open && v.needed === 2 ? `${v.signed} of 2 signed` : open ? v.proposedBy : DECISION[v.state].label, amount: key ? undefined : amount, state: v.state, filter: open && !v.mine && !v.blocked ? "review" : open || v.state === "sent-back" || v.state === "approved" ? "waiting" : "done" };
}

/** One row for a whole group, with the ones set apart. */
export function deskGroup(v: GroupView): DeskItem {
  const open = v.state === "open" || v.state === "stopped", apart = v.apart.filter((a) => a.state === "needs-review"), all = open ? [...v.items, ...apart] : v.items;
  const failed = v.items.filter((i) => i.state === "not-executed" || i.note?.startsWith("It changed")).length;
  return {
    id: v.id, title: `${all.length} ${all.length === 1 ? v.noun.one : v.noun.many}`, amount: totalOf(all), count: all.length,
    note: v.state === "stopped" ? "Can’t be approved together" : open ? `${v.items.length} alike${apart.length ? `, ${apart.length} set apart` : ""}` : v.unsaved ? `${v.unsaved} not saved yet` : v.state === "split" ? "Reviewed one by one" : v.state === "sent-back" ? DECISION["sent-back"].label : failed ? `${failed} didn’t run` : v.items.every((i) => i.state === "executed") ? DECISION.executed.label : DECISION.approved.label,
    state: open ? "needs-review" : v.state === "sent-back" ? "sent-back" : failed ? "not-executed" : v.record ? (v.items.every((i) => i.state === "executed") ? "executed" : "approved") : "held",
    filter: open || (v.unsaved && v.decidedBy?.me) ? "review" : v.state === "sent-back" || v.unsaved ? "waiting" : "done",
  };
}

/** The ids that are part of an open group. Give those rows `hidden: true`. */
export const inGroups = (groups: GroupView[]) => new Set(groups.filter((g) => g.state === "open" || g.state === "stopped").flatMap((g) => [...g.items, ...g.apart].map((i) => i.id)));

export type ReviewDeskProps = Omit<React.HTMLAttributes<HTMLElement>, "children"> & {
  items: DeskItem[];
  /** The panel for one item. Pass `unavailable` on to it, so nothing can be approved while offline. `open` shows another item. */
  renderItem: (id: string, o: { unavailable?: string; open: (id: string) => void }) => React.ReactNode;
  history?: (id: string) => HistoryItem[] | undefined;
  /** outage: the list can't be refreshed. Being offline is noticed by itself. */
  status?: "ready" | "loading" | "outage";
  /** When the list was last refreshed: "15:29". */
  asOf?: string;
  onRetry?: () => void;
  titleAs?: "h1" | "h2";
};

const FILTERS: [DeskFilter, string][] = [["review", "To review"], ["waiting", "Waiting"], ["done", "Done"]];
const EMPTY: Record<DeskFilter, [string, string]> = { review: ["Nothing to review", "New requests appear here."], waiting: ["Nothing is waiting", "Requests you’ve signed or sent back appear here until they’re finished."], done: ["Nothing yet", "Finished requests appear here."] };
const KEY = "cs-desk-shortcuts";
const readKeys = () => { try { return localStorage.getItem(KEY) !== "off"; } catch { return true; } };
const never = () => () => undefined;
const isPhone = () => window.matchMedia("(max-width: 767px)").matches;
const watchOnline = (f: () => void) => { window.addEventListener("online", f); window.addEventListener("offline", f); return () => { window.removeEventListener("online", f); window.removeEventListener("offline", f); }; };

export function ReviewDesk({ items, renderItem, history, status = "ready", asOf, onRetry, titleAs: H = "h2", className, ...props }: ReviewDeskProps) {
  const id = React.useId();
  const online = React.useSyncExternalStore(watchOnline, () => navigator.onLine, () => true);
  const [filter, setFilter] = React.useState<DeskFilter>("review");
  const inFilter = (f: DeskFilter) => items.filter((i) => i.filter === f && !i.hidden);
  const requests = (f: DeskFilter) => inFilter(f).reduce((n, i) => n + (i.count ?? 1), 0);
  // The rows on screen. They only change when the person asks for it.
  const [rows, setRows] = React.useState<string[]>(() => inFilter("review").map((i) => i.id));
  if (!rows.length && inFilter(filter).length) setRows(inFilter(filter).map((i) => i.id));
  const [chosen, setChosen] = React.useState<string | null>(null);
  const [onPhone, setOnPhone] = React.useState(false); // phones show the list or the review
  const current = chosen ?? rows[0] ?? null;
  const byId = new Map(items.map((i) => [i.id, i]));
  const item = current ? byId.get(current) : undefined;

  const list = rows.flatMap((r) => byId.get(r) ?? []);
  const fresh = inFilter(filter).filter((i) => !rows.includes(i.id)).length;
  const toReview = inFilter("review"), count = `${requests("review")} to review`;
  const after = current ? rows.slice(rows.indexOf(current) + 1) : [];
  const next = item && item.filter === "review" ? undefined : toReview.find((i) => after.includes(i.id)) ?? toReview[0];
  const decided = !!item && item.filter !== "review";
  const goNext = (to: DeskItem) => { refresh("review"); if (isPhone()) window.history.replaceState({ ...window.history.state, csDesk: to.id }, ""); go("review"); setChosen(to.id); };

  const off = !online ? `You’re offline. ${asOf ? `This is the list from ${asOf}. ` : ""}You can read, but not approve. Nothing is saved up to send later.` : status === "outage" ? "Can’t check for changes. You can read requests, but not approve them: they may have changed." : status === "loading" && items.length ? "Getting the latest versions…" : undefined;

  const region = React.useRef<HTMLDivElement>(null), listRef = React.useRef<HTMLUListElement>(null);
  const scroll = React.useRef(0), pushed = React.useRef(false);
  const move = React.useRef<"review" | "list" | null>(null), [, moved] = React.useReducer((n: number) => n + 1, 0); // where focus goes after the next render
  const refresh = (f = filter) => { setFilter(f); setRows(inFilter(f).map((i) => i.id)); };
  const row = (x: string | null) => Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? []).find((b) => b.dataset.row === x);

  const go = (to: "review" | "list") => { move.current = to; moved(); };
  const show = (x: string) => {
    if (isPhone()) {
      if (!onPhone) { scroll.current = window.scrollY; window.history.pushState({ ...window.history.state, csDesk: x }, ""); pushed.current = true; }
      setOnPhone(true);
    }
    go("review");
    setChosen(x);
  };
  const back = () => { if (pushed.current) window.history.back(); else { go("list"); setOnPhone(false); } };
  React.useEffect(() => {
    const pop = (e: PopStateEvent) => {
      const x = (e.state as { csDesk?: string } | null)?.csDesk;
      pushed.current = !!x; move.current = x ? "review" : "list"; moved();
      setOnPhone(!!x); if (x) setChosen(x);
    };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);
  React.useLayoutEffect(() => {
    const m = move.current;
    move.current = null;
    if (m === "review") { region.current?.focus({ preventScroll: true }); if (isPhone()) region.current?.scrollIntoView({ block: "start" }); }
    else if (m === "list" && isPhone()) { window.scrollTo(0, scroll.current); row(current)?.focus({ preventScroll: true }); }
  });

  const press = React.useRef({ at: -Infinity, x: 0, y: 0, screen: "" }), screen = `${current} ${onPhone} ${decided}`;
  const ignoreSecondPress = (e: React.MouseEvent) => {
    const p = press.current, now = { at: e.timeStamp, x: e.clientX, y: e.clientY, screen };
    press.current = now;
    if (!e.detail || p.screen === screen || now.at - p.at > 500 || Math.hypot(now.x - p.x, now.y - p.y) > 24 || (!onPhone && isPhone())) return; // detail 0: the keyboard. A phone's list can't decide anything
    press.current = { ...now, screen: p.screen }; // a third quick press is ignored too
    e.preventDefault();
    e.stopPropagation();
  };

  const [help, setHelp] = React.useState(false);
  const stored = React.useSyncExternalStore(never, readKeys, () => true), [set, setKeys] = React.useState<boolean | null>(null), keys = set ?? stored;
  React.useEffect(() => {
    if (!keys) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || t.closest?.("input, textarea, select, [contenteditable=true], [role=dialog], [role=alertdialog]")) return;
      if (e.key === "?") { e.preventDefault(); setHelp(true); return; }
      if (e.key !== "j" && e.key !== "k") return;
      const all = Array.from(listRef.current?.querySelectorAll<HTMLElement>("[data-row]") ?? []), at = all.indexOf(document.activeElement as HTMLElement);
      const from = at < 0 ? all.findIndex((b) => b.getAttribute("aria-current")) : at + (e.key === "j" ? 1 : -1);
      all[Math.max(0, Math.min(all.length - 1, from))]?.focus();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [keys]);

  return (
    <section aria-labelledby={`${id}-title`} data-review-desk="" data-view={onPhone ? "review" : "list"} className={cn("font-cs-sans flex w-full min-w-0 flex-col gap-cs-4", className)} {...props} onClickCapture={(e) => { ignoreSecondPress(e); props.onClickCapture?.(e); }}>
      <header className={cn("flex min-h-11 flex-wrap items-center gap-x-cs-4 gap-y-cs-2", onPhone && "max-md:sticky max-md:top-(--cs-desk-top,0px) max-md:z-20 max-md:-mx-cs-4 max-md:bg-surface-base max-md:px-cs-4")}>
        <H id={`${id}-title`} className={cn("text-heading-2 text-text-primary", onPhone && "max-md:sr-only")}>{mixed(count)}</H>
        {onPhone ? <Button variant="ghost" icon={ChevronLeft} showIcon label={count} aria-label={`Back to the list, ${count}`} className="-ml-cs-3 h-11 md:hidden" onClick={back} /> : null}
        <div className="ml-auto flex items-center gap-cs-3">
          {decided ? <div className={cn("flex items-center gap-cs-3", onPhone && "max-md:hidden")}>{next ? <><span className="max-w-[320px] truncate text-body-s text-text-secondary max-md:hidden">{mixed(next.title)}</span><Button variant="primary" label="Next" aria-label={`Next: ${next.title}`} className="max-md:h-11 max-md:px-cs-5" onClick={() => goNext(next)} /></> : <span className="text-body-s text-text-secondary">Nothing left to review</span>}</div> : null}
          <Dialog open={help} onOpenChange={setHelp} trigger={<Button variant="secondary" label="?" aria-label="Keyboard shortcuts" className="max-md:hidden" />} title="Keyboard shortcuts" actions={<DialogClose {...slot}><Button variant="primary" label="Close" /></DialogClose>} body={
            <div className="flex flex-col gap-cs-4">
              <div className="grid grid-cols-[auto_1fr] gap-x-cs-4 gap-y-cs-2">{[["J", "Next row"], ["K", "Previous row"], ["Enter", "Open the row"], ["?", "Show this"]].map(([k, what]) => <React.Fragment key={k}><kbd className="font-cs-mono text-data-m text-text-primary">{k}</kbd><span>{what}</span></React.Fragment>)}</div>
              <p>No key approves anything.</p>
              <Switch label="Use shortcuts" on={keys} onOnChange={(on) => { setKeys(on); try { localStorage.setItem(KEY, on ? "on" : "off"); } catch { /* storage is blocked */ } }} />
            </div>
          } />
        </div>
        {/* Always one line tall, so going offline doesn't push anything down. In a phone's review, the panel says it. */}
        <div className={cn("flex min-h-7 basis-full flex-wrap items-center gap-x-cs-3", onPhone && "max-md:hidden")}>
          <p role="status" className={cn("text-body-s text-pretty", off ? "text-text-primary" : "text-text-tertiary")}>{off ?? (asOf ? mixed(`Updated ${asOf}`) : "")}</p>
          {status === "outage" && online && onRetry ? <Button variant="secondary" size="sm" label="Try again" onClick={onRetry} /> : null}
        </div>
      </header>

      <div className="grid items-start gap-cs-6 md:grid-cols-[minmax(240px,360px)_minmax(0,1fr)]">
        <div className={cn("flex min-w-0 flex-col gap-cs-1 rounded-md md:bg-surface-raised md:p-cs-2 md:inset-ring md:inset-ring-border-card", onPhone && "max-md:hidden")}>
          <div role="group" aria-label="Filter" className="flex gap-cs-1">
            {FILTERS.map(([f, label]) => <button key={f} type="button" aria-pressed={filter === f} onClick={() => { setChosen(current); refresh(f); }} className={cn("min-h-8 rounded-pill px-cs-3 text-label-s max-md:min-h-11", filter === f ? "bg-action-secondary text-text-primary" : "text-text-secondary hover:bg-surface-hover", stateTransition, focusRing)}>{mixed(`${label} ${requests(f)}`)}</button>)}
          </div>
          <div role="status" className="flex min-h-8 items-center px-cs-2">{fresh ? <button type="button" onClick={() => { setChosen(current); refresh(); }} className={cn("min-h-6 rounded-sm px-cs-1 text-label-s text-accent-text underline-offset-2 hover:underline max-md:min-h-8", focusRing)}>{mixed(`Show ${fresh} new`)}</button> : null}</div>
          {list.length ? (
            <ul ref={listRef} aria-label={FILTERS.find(([f]) => f === filter)![1]} className="flex flex-col">
              {list.map((i) => (
                <li key={i.id}>
                  <button type="button" data-row={i.id} aria-current={i.id === current ? "true" : undefined} onClick={() => show(i.id)} className={cn("relative flex min-h-13 w-full items-center gap-cs-3 rounded-sm px-cs-3 py-cs-2 text-left max-md:min-h-15 max-md:px-cs-1", i.id === current ? "md:bg-surface-selected md:before:absolute md:before:top-cs-3 md:before:bottom-cs-3 md:before:left-0 md:before:w-0.5 md:before:rounded-full md:before:bg-accent-default" : "hover:bg-surface-hover", stateTransition, focusRing, "focus-visible:-outline-offset-2")}>
                    <Glyph state={i.state} size={16} /><span className="sr-only">{DECISION[i.state].label}, </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-cs-0-5"><span className="text-label-m break-words text-text-primary">{mixed(i.title)}</span>{i.note ? <span className="text-caption text-text-tertiary"><span className="sr-only">, </span>{mixed(i.note)}</span> : null}</span>
                    {i.amount ? <span className="font-cs-mono shrink-0 text-data-s text-text-primary"><span className="sr-only">, </span>{i.amount}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex flex-col gap-cs-1 p-cs-3">
              <p className="text-label-m text-text-primary">{status === "loading" ? "Getting the requests…" : off ? "No list to show" : EMPTY[filter][0]}</p>
              <p className="text-body-s text-pretty text-text-secondary">{status === "loading" ? "They appear when they’re ready." : off ? "It loads when the connection is back." : EMPTY[filter][1]}</p>
            </div>
          )}
        </div>

        <div ref={region} role="group" aria-label="Review" tabIndex={-1} className={cn("flex min-w-0 scroll-mt-[calc(var(--cs-desk-top,0px)+48px)] flex-col gap-cs-3 outline-none", !onPhone && "max-md:hidden")}>
          {item ? <React.Fragment key={item.id}><Item id={item.id} render={renderItem} unavailable={off && (!online ? "You’re offline, so this can’t be approved now." : status === "outage" ? "It may have changed, so it can’t be approved now." : "Getting the latest version…")} open={show} />
            {/* Phones: Next goes below the result, within thumb reach. On a wide screen it stays in the header. */}
            {decided && onPhone ? <div data-desk-next="" className="flex flex-col gap-cs-2 md:hidden">{next ? <><Button variant="primary" label="Next" aria-label={`Next: ${next.title}`} className="h-12 w-full" onClick={() => goNext(next)} /><span className="text-body-s text-text-secondary">{mixed(`Next: ${next.title}`)}</span></> : <p className="text-body-s text-text-secondary">Nothing left to review</p>}</div> : null}
            <History items={history?.(item.id)} /></React.Fragment> : current ? <p className="text-body-m text-text-secondary">This request isn’t in the queue any more.</p> : null}
        </div>
      </div>
    </section>
  );
}

const Item = ({ id, render, ...o }: { id: string; render: ReviewDeskProps["renderItem"]; unavailable?: string; open: (id: string) => void }) => render(id, o);

function History({ items }: { items?: HistoryItem[] }) {
  if (!items?.length) return null;
  return (
    <details className="group/history max-w-[var(--cs-content-prose)]">
      <summary className={cn("flex min-h-7 w-fit cursor-pointer list-none items-center gap-cs-2 rounded-sm max-md:min-h-11 [&::-webkit-details-marker]:hidden", focusRing)}>
        <ChevronRight aria-hidden="true" className="size-4 text-text-tertiary group-open/history:rotate-90" strokeWidth={1.5} absoluteStrokeWidth />
        <span className="text-label-m text-text-primary">History</span><span className="font-cs-mono text-data-s text-text-tertiary">{items.length}</span>
      </summary>
      <SignOffHistory className="mt-cs-2" items={items} />
    </details>
  );
}
