"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn, focusRing, mixed } from "@/registry/countersign/lib/utils";
import type { AnyDecisionState } from "@/registry/countersign/lib/decision";
import { DECISION } from "@/registry/countersign/lib/decision";
import { countOf, totalOf, type GroupView } from "@/registry/countersign/lib/review-group";
import { Button } from "@/registry/countersign/ui/button";
import { Checkbox } from "@/registry/countersign/ui/checkbox";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { Input } from "@/registry/countersign/ui/input";
import { StrokeMark } from "@/registry/countersign/ui/countersign-stroke";
import { AnswerOption } from "@/registry/countersign/ui/sign-off-panel";

/*
 * Group review panel. Figma: Trust › Group review panel. Many ordinary requests that passed the same rule, approved
 * together after opening a few picked at random. It shows a GroupView (from groupView() in lib/review-group); the rules
 * live in that core and on your server, not here.
 *
 * - The sample is for noticing a wrong rule, not for finding one bad request. The panel says so, and never says "safe".
 * - Each opened request shows its evidence and asks a question about it. The panel only repeats what the person
 *   answered ("Your answers fit the rule"): it can't know whether the answers are right.
 * - Approve comes after the sample in the page, on phones too. It isn't pinned.
 * - Saving an answer moves nothing: the request stays open until the next one is. If it folded away at once, Approve
 *   would slide under the pointer, and a double click on "Save answer" would approve the group.
 * - The unavailable Approve says why when it's pressed, and Send back says so when the reason is empty. Both are
 *   announced, and both appear below what was pressed, so nothing moves under the pointer.
 * - After approval every failure has its own line. Only the ones that ran are added up.
 */

export type GroupReviewPanelProps = Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> & {
  view: GroupView;
  /** The server refused: its reason, in plain words. */
  refusal?: string;
  /** Offline, or a check is down: why nothing can be approved now. */
  unavailable?: string;
  pending?: boolean;
  /** Fetch the evidence now and record that it was opened: openItem(). */
  onOpen?: (id: string) => void;
  onAnswer?: (id: string, value: string) => void;
  /** The ids still ticked. Also called by "Finish saving" after a crash. */
  onSign?: (ids: string[]) => void;
  onSendBack?: (reason: string) => void;
  /** Review one by one. */
  onSplit?: () => void;
  /** Open a request that was set apart, on its own. */
  onReview?: (id: string) => void;
  titleAs?: "h2" | "h3";
};

// Unavailable, but still focusable: `disabled` would drop the keyboard focus of somebody who is on the button.
const EMPTY = "Write what’s wrong, or what should change.";
const OFF = { "aria-disabled": true, "data-unavailable": "", className: "cursor-not-allowed bg-surface-hover text-text-disabled enabled:hover:bg-surface-hover enabled:active:bg-surface-hover", onClick: () => undefined } as const;
const well = "rounded-sm bg-surface-inset";
const phoneButtons = "flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1 max-md:[&>button:first-child]:basis-full";

type Focus = { after: "open" | "answer"; id: string } | { after: "decide" } | null;

export function GroupReviewPanel({ view, refusal, unavailable, pending = false, onOpen, onAnswer, onSign, onSendBack, onSplit, onReview, titleAs: H = "h3", className, ...props }: GroupReviewPanelProps) {
  const id = React.useId();
  const [out, setOut] = React.useState<string[]>([]);
  const [picks, setPicks] = React.useState<Record<string, string>>({});
  const [kept, setKept] = React.useState<string | null>(null); // answered, and still open
  const [reason, setReason] = React.useState<string | null>(null);
  const [empty, setEmpty] = React.useState(false); // Send back was pressed with no reason
  const [asked, setAsked] = React.useState(false); // the unavailable Approve was pressed
  const [drawn, setDrawn] = React.useState(false);
  const root = React.useRef<HTMLElement>(null), next = React.useRef<Focus>(null), field = React.useRef<HTMLInputElement>(null);

  const { noun, sample, state } = view;
  const live = state === "open" || state === "stopped";
  const ticked = view.items.filter((i) => !out.includes(i.id)), total = totalOf(ticked);
  type Sampled = GroupView["sample"][number];
  const reading = sample.some((s) => s.evidence && !s.answer && !s.left);
  const isOpen = (s: Sampled) => !!s.evidence && !s.left && (s.answer ? kept === s.id && !reading : state === "open");
  const pickOf = (s: Sampled) => picks[s.id] ?? view.answers.find((a) => a.label === s.answer)?.value;
  const saved = (s: Sampled) => !!s.answer && (!isOpen(s) || view.answers.find((a) => a.value === pickOf(s))?.label === s.answer);
  const done = sample.filter(saved).length, ready = done === sample.length;
  const covers = `${countOf(ticked.length, noun)}${total ? `, ${total} in total` : ""}`;
  const chosen = sample.filter((s) => s.chosen).length, random = sample.length - chosen, toDo = sample.filter((s) => !saved(s));
  // Why Approve is unavailable, in words. Said when somebody presses it anyway.
  const why = unavailable ?? (!ticked.length ? `Tick at least one ${noun.one}.` : ready ? null : toDo.length === 1 && toDo[0].evidence ? `Save an answer for ${toDo[0].title} first.` : toDo.length === sample.length && !chosen ? `Open and answer the ${random} picked ${random === 1 ? noun.one : noun.many} first.` : `Open and answer ${toDo.length} more first.`);
  // Focus follows this person's own action, once its result is on screen. If the server refuses, it stays where it is.
  React.useEffect(() => {
    const f = next.current, at = document.activeElement;
    if (!f) return;
    if (refusal) { next.current = null; return; }
    const item = "id" in f ? sample.find((s) => s.id === f.id) : undefined;
    const target = f.after === "open" ? (item?.evidence ? Array.from(root.current?.querySelectorAll<HTMLElement>("[data-evidence]") ?? []).find((e) => e.dataset.evidence === f.id) : null) : f.after === "answer" ? (item?.answer || !live ? root.current?.querySelector<HTMLElement>("[data-next]") : null) : live ? null : root.current?.querySelector<HTMLElement>("[data-next]");
    if (!target) return;
    next.current = null;
    if (!at || at === document.body || root.current?.contains(at)) target.focus();
  });

  const title = state === "signed" || state === "saving" ? view.record ?? `${view.decidedBy?.name} sent these back` : state === "sent-back" ? `${view.decidedBy?.name} sent back ${countOf(view.items.length, noun)}` : state === "split" ? `${view.decidedBy?.name} chose to review these one by one` : state === "empty" ? `No ${noun.many} left in this group` : `${countOf(view.items.length, noun)}${totalOf(view.items) ? `, ${totalOf(view.items)} in total` : ""}`;
  const ran = view.items.filter((i) => i.state === "executed"), single = view.items.filter((i) => i.state !== "executed" && (i.note || i.state !== "approved")), waiting = view.items.filter((i) => i.state === "approved" && !i.note);
  const badge: AnyDecisionState | null = live ? "needs-review" : state === "sent-back" ? "sent-back" : view.record && view.items.length ? (ran.length === view.items.length ? "executed" : "approved") : null;
  const amounts = view.items.map((i) => i.amount).filter((a) => !!a).sort((a, b) => a.value - b.value);
  const range = amounts.length > 1 && total !== undefined ? `${totalOf([{ amount: amounts[0] }])} to ${totalOf([{ amount: amounts[amounts.length - 1] }])}` : "";
  const firstOpen = sample.find((s) => !s.evidence && !s.answer && !s.left);

  return (
    <section ref={root} aria-labelledby={`${id}-title`} data-group-review-panel="" data-state={state} className={cn("font-cs-sans flex w-full min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-md:p-cs-4", className)} {...props}>
      <div className="flex flex-wrap items-center gap-x-cs-2 gap-y-cs-1">
        {badge ? <DecisionBadge state={badge} /> : null}
        <span className="text-data-xs text-text-secondary">{view.proposedBy}</span>
      </div>
      <div className="flex flex-col items-start gap-cs-1">
        <H id={`${id}-title`} tabIndex={-1} data-next={live ? undefined : ""} className="text-heading-3 text-balance text-text-primary outline-none">{title}</H>
        {live ? <p className="text-body-s text-pretty text-text-secondary">They all passed one rule: {view.rule}.{state === "open" && !done ? " Nobody has looked at them one by one." : ""}</p> : null}
        {view.record && view.items.length ? <StrokeMark draw={drawn} /> : null}
        {state === "sent-back" || (state === "saving" && view.reason) ? <p className="text-body-s text-pretty text-text-secondary">Nothing ran. The reason: “{view.reason}”</p> : state === "split" ? <p className="text-body-s text-text-secondary">Nothing ran. Each one is in the queue on its own.</p> : null}
      </div>

      {live ? (
        <div role="group" aria-labelledby={`${id}-sample`} className="flex flex-col gap-cs-1-5">
          <p id={`${id}-sample`} role="status" tabIndex={-1} data-next={state === "open" && ready ? "" : undefined} className="text-label-m text-text-primary outline-none">
            {(state === "stopped" ? `You opened ${sample.filter((s) => s.evidence).length}` : ready ? `You opened ${sample.length}. Your ${sample.length === 1 ? "answer fits" : "answers fit"} the rule.` : `Open ${random} picked at random${chosen ? `, and ${chosen} you chose` : ""}${done ? ` · ${done} of ${sample.length} answered` : ""}`)}
          </p>
          {sample.filter((s) => state === "open" || s.answer).map((s) => {
            const open = isOpen(s), value = pickOf(s), same = saved(s);
            return (
              <div key={s.id} className={cn(well, "flex flex-col gap-cs-2 px-cs-3 py-cs-1-5")}>
                <div className="flex min-h-7 items-center gap-x-cs-3 max-md:min-h-11">
                  <p className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-cs-3"><span className="text-label-m text-text-primary">{mixed(s.title)}</span>{s.amountText ? <span className="font-cs-mono text-data-s text-text-secondary">{s.amountText}</span> : null}</p>
                  {open ? null : s.answer ? (
                    <>
                      <span className="text-label-s text-text-primary"><span className="sr-only">Your answer: </span>{s.answer}</span>
                      {state === "open" && !s.left ? <Button variant="ghost" size="sm" label="Change" aria-label={`Change the answer for ${s.title}`} className="-mr-cs-2 max-md:h-11" onClick={() => { next.current = { after: "open", id: s.id }; setKept(s.id); }} /> : null}
                    </>
                  ) : <Button variant="secondary" size="sm" label="Open" aria-label={`Open ${s.title}`} data-next={firstOpen === s ? "" : undefined} className="max-md:h-11 max-md:px-cs-5" onClick={() => { setAsked(false); next.current = { after: "open", id: s.id }; onOpen?.(s.id); }} />}
                </div>
                {open ? (
                  <div role="group" aria-label={`Evidence for ${s.title}`} tabIndex={-1} data-evidence={s.id} className="flex flex-col gap-cs-2 pb-cs-1-5 outline-none">
                    <dl className="flex flex-col">
                      {s.evidence!.map((f, i) => (
                        <div key={i} className="grid grid-cols-[80px_minmax(0,1fr)] items-baseline gap-cs-3 py-cs-0-5">
                          <dt className="text-body-s text-text-tertiary">{f.label}</dt>
                          <dd className="min-w-0 text-body-s break-words text-text-primary">{mixed(f.value)}</dd>
                        </div>
                      ))}
                    </dl>
                    <div role="group" aria-label={view.question} className="flex flex-col gap-cs-1-5">
                      <p aria-hidden="true" className="text-label-m text-text-primary">{view.question}</p>
                      <div className="grid grid-cols-2 gap-cs-1-5 lg:grid-cols-4 [&>button]:bg-surface-raised [&>button[aria-pressed=true]]:bg-surface-selected [&>button[aria-pressed=true]]:inset-ring [&>button[aria-pressed=true]]:inset-ring-border-strong">
                        {view.answers.map((a) => <AnswerOption key={a.value} label={a.label} on={value === a.value} disabled={state !== "open"} onClick={() => setPicks((p) => ({ ...p, [s.id]: a.value }))} />)}
                      </div>
                    </div>
                    <Button size="sm" variant={value && !same && !unavailable ? "primary" : "secondary"} label={same ? "Saved" : "Save answer"} aria-label={`${same ? "Saved" : "Save"} answer for ${s.title}`} loading={pending} {...(value && !same && !unavailable ? { className: "self-start max-md:h-11 max-md:px-cs-5", onClick: () => { setAsked(false); next.current = { after: "answer", id: s.id }; setKept(s.id); onAnswer?.(s.id, value); } } : { ...OFF, className: cn(OFF.className, "self-start max-md:h-11 max-md:px-cs-5") })} />
                  </div>
                ) : null}
              </div>
            );
          })}
          {state === "open" ? <p className="text-body-s text-pretty text-text-tertiary">{(ready && view.items.length > sample.length ? `Nobody has looked at the other ${view.items.filter((i) => !sample.some((s) => s.id === i.id)).length}.` : `This is to notice a wrong rule, not to find one bad ${noun.one}.`)}</p> : null}
        </div>
      ) : null}

      {state === "stopped" ? (
        <div tabIndex={-1} data-next="" className={cn(well, "flex flex-col gap-cs-1 p-cs-3 outline-none")}>
          <p className="text-label-m text-text-primary">These can’t be approved together any more</p>
          <p className="text-body-s text-pretty text-text-secondary">{view.stopped} Others may have the same problem.</p>
        </div>
      ) : null}

      {!live && view.record ? (
        <ul aria-label="Results" className="flex flex-col gap-cs-1-5">
          {single.map((i) => <Result key={i.id} state={i.state} title={`${i.title}${i.amountText ? ` · ${i.amountText}` : ""}`} note={`${DECISION[i.state].label}${i.note ? `: ${i.note}` : ""}`} />)}
          {waiting.length ? <Result state="approved" title={`${countOf(waiting.length, noun)} signed, no result yet`} /> : null}
          {ran.length ? <Result state="executed" title={`${countOf(ran.length, noun)} ran${totalOf(ran) ? ` · ${totalOf(ran)}` : ""}`} /> : null}
        </ul>
      ) : null}
      <div role="status" className="empty:absolute">{view.left.length ? <ul aria-label="Left the group" className="flex flex-col gap-cs-0-5">{view.left.map((l) => <li key={l.id} className="text-body-s text-text-secondary">{`Not included: ${l.title}. ${l.reason}.`}</li>)}</ul> : null}</div>

      {live && view.items.length ? (
        <More title={`All ${countOf(view.items.length, noun)}`} note={out.length && ticked.length < view.items.length ? `${view.items.length - ticked.length} taken out` : range}>
          <ul className="flex flex-col">
            {view.items.map((i) => (
              <li key={i.id} className="flex min-h-9 items-center gap-cs-3 max-md:min-h-11">
                {state === "open" ? <Checkbox className="min-w-0 flex-1" label={mixed(i.title)} checked={!out.includes(i.id)} onCheckedChange={(c) => setOut((o) => (c ? o.filter((x) => x !== i.id) : [...o, i.id]))} /> : <span className="min-w-0 flex-1 text-body-m text-text-primary">{mixed(i.title)}</span>}
                {i.amountText ? <span className="font-cs-mono text-data-s text-text-primary">{i.amountText}</span> : null}
                {state === "open" ? <Button variant="ghost" size="sm" label="Open" aria-label={`Open ${i.title} too`} className={cn("max-md:h-11", sample.some((s) => s.id === i.id) && "invisible")} onClick={() => { setAsked(false); next.current = { after: "open", id: i.id }; onOpen?.(i.id); }} /> : null}
              </li>
            ))}
          </ul>
        </More>
      ) : null}
      {!live && view.record && view.items.length ? (
        <More title={`All ${countOf(view.items.length, noun)}`} note="each with its own result">
          <ul className="flex flex-col">{view.items.map((i) => <li key={i.id} className="flex min-h-8 items-center gap-cs-2"><Glyph state={i.state} size={16} /><span className="min-w-0 flex-1 text-body-m text-text-primary">{mixed(i.title)}<span className="sr-only">, {DECISION[i.state].label}</span></span>{i.amountText ? <span className="font-cs-mono text-data-s text-text-primary">{i.amountText}</span> : null}</li>)}</ul>
        </More>
      ) : null}
      {view.apart.length ? (
        <More title={`${view.apart.length} set apart`} note={live ? "not in this approval" : "reviewed on their own"}>
          <ul className="flex flex-col gap-cs-1">{view.apart.map((a) => <li key={a.id} className="flex items-center gap-cs-3 py-cs-1"><span className="flex min-w-0 flex-1 flex-col"><span className="text-body-m text-text-primary">{mixed(a.title)}</span><span className="text-body-s text-text-secondary">{mixed(a.reason)}</span></span>{a.amountText ? <span className="font-cs-mono text-data-s text-text-primary">{a.amountText}</span> : null}{a.state !== "needs-review" ? <span className="text-label-s text-text-secondary">{DECISION[a.state].label}</span> : onReview ? <Button variant="secondary" size="sm" label="Review" aria-label={`Review ${a.title}`} className="max-md:h-11" onClick={() => onReview(a.id)} /> : null}</li>)}</ul>
        </More>
      ) : null}

      {refusal ? <p role="alert" className="text-body-s text-pretty text-text-primary">{refusal}</p> : null}
      {live && unavailable ? <p id={`${id}-off`} className="text-body-s text-pretty text-text-secondary">{unavailable}</p> : null}

      {live && reason !== null ? (
        <form className="flex flex-col gap-cs-2" onSubmit={(e) => { e.preventDefault(); if (!reason.trim()) { setEmpty(true); field.current?.focus(); return; } next.current = { after: "decide" }; onSendBack?.(reason.trim()); }} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); setEmpty(false); setReason(null); } }}>
          <Input ref={field} mono={false} autoFocus label={`Why are you sending back ${countOf(view.items.length, noun)}?`} hint="The agent gets this for each one. Not a rejection." error={empty && !reason.trim() ? EMPTY : undefined} value={reason} onChange={(e) => setReason(e.target.value)} />
          <p role="status" className="sr-only">{empty && !reason.trim() ? EMPTY : ""}</p>
          <div className={phoneButtons}>
            <Button type="submit" variant="primary" label={`Send ${view.items.length} back`} loading={pending} />
            <Button variant="ghost" label="Back" onClick={() => { setEmpty(false); setReason(null); }} />
          </div>
        </form>
      ) : live ? (
        <div className="flex flex-col gap-cs-2">
          {state === "open" ? <p id={`${id}-covers`} className="text-body-s text-text-secondary">{mixed(ticked.length ? `Your signature will cover ${covers}.` : "Nothing is ticked.")}</p> : null}
          <div className={phoneButtons}>
            {state === "open" ? (ready && ticked.length && !unavailable ? <Button variant="primary" label={`Approve ${countOf(ticked.length, noun)}`} aria-describedby={`${id}-covers`} loading={pending} onClick={() => { setDrawn(true); next.current = { after: "decide" }; onSign?.(ticked.map((i) => i.id)); }} /> : <Button variant="secondary" label={`Approve ${countOf(ticked.length, noun)}`} aria-describedby={unavailable ? `${id}-off` : ready ? `${id}-covers` : `${id}-sample`} {...OFF} onClick={() => setAsked(true)} />) : null}
            <Button variant={state === "stopped" ? "primary" : "secondary"} label="Send all back" {...(pending ? OFF : { onClick: () => { setEmpty(false); setReason(view.stopped ? `${view.stopped} Please check the others too.` : ""); } })} />
            {state === "stopped" || sample.length >= view.items.length ? <Button variant="secondary" label="Review one by one" {...(pending ? OFF : { onClick: () => { next.current = { after: "decide" }; onSplit?.(); } })} /> : null}
          </div>
          {state === "open" ? <p role="status" className="text-body-s text-pretty text-text-primary empty:absolute">{asked && why ? why : ""}</p> : null}
        </div>
      ) : view.unsaved ? (
        <div className={cn(well, "flex flex-wrap items-center justify-between gap-cs-3 p-cs-3")}>
          <p className="text-body-s text-text-primary">{mixed(`${countOf(view.unsaved, noun)} ${view.unsaved === 1 ? "isn’t" : "aren’t"} saved yet. ${view.record ? "They haven’t been signed, and they won’t run." : "They haven’t been sent back."}`)}</p>
          {view.decidedBy?.me ? <Button variant="primary" label="Finish saving" loading={pending} onClick={() => (view.record ? onSign?.([]) : onSendBack?.(view.reason ?? ""))} /> : null}
        </div>
      ) : null}
    </section>
  );
}

function Result({ state, title, note }: { state: AnyDecisionState; title: string; note?: string }) {
  return (
    <li className={cn(well, "flex items-start gap-cs-3 p-cs-3")}>
      <Glyph state={state} size={16} />
      <span className="flex min-w-0 flex-col gap-cs-0-5"><span className="text-label-m text-text-primary">{mixed(title)}</span>{note ? <span className="text-body-s text-pretty text-text-secondary">{note}</span> : null}</span>
    </li>
  );
}

function More({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return (
    <details className="group/more">
      <summary className={cn("flex min-h-7 w-fit cursor-pointer list-none items-center gap-cs-2 rounded-sm max-md:min-h-11 [&::-webkit-details-marker]:hidden", focusRing)}>
        <ChevronRight aria-hidden="true" className="size-4 text-text-tertiary group-open/more:rotate-90" strokeWidth={1.5} absoluteStrokeWidth />
        <span className="text-label-m text-text-primary">{mixed(title)}</span>
        <span className="text-body-s text-text-tertiary">{mixed(note)}</span>
      </summary>
      <div className="max-h-[320px] overflow-y-auto pt-cs-1 pl-cs-6 max-md:max-h-none max-md:pl-0">{children}</div>
    </details>
  );
}
