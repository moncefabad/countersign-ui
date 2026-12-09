"use client";

import * as React from "react";
import { ArrowRight } from "lucide-react";
import { cn, focusRing, mixed, stateTransition } from "@/registry/countersign/lib/utils";
import type { Answer, ReviewView } from "@/registry/countersign/lib/review";
import type { UndoView } from "@/registry/countersign/lib/review-undo";
import { Button } from "@/registry/countersign/ui/button";
import { Input } from "@/registry/countersign/ui/input";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { StrokeMark } from "@/registry/countersign/ui/countersign-stroke";

/*
 * Sign-off panel. Figma: Trust › Sign-off panel. One person's view of a request that needs one or two signatures.
 * It shows a ReviewView (from viewFor() in lib/review); the rules live in that core and on your server, not here.
 *
 * - Ask first, then show: the key fact's question comes before its answer. After a pick, the request's own answer
 *   is marked on the same list. "I'm not sure" shows the facts, with no penalty.
 * - When the key fact is new or changed, the change is shown straight away and the question is how it was confirmed.
 * - The answers are buttons, not radios: arrowing through radios selects them, so a keyboard user would see the
 *   answer before choosing.
 * - Never swap content under the pointer: when a new version arrives, the old one stays on screen, can't be signed,
 *   and a notice offers the new one. Focus doesn't move. Signatures on the old version are marked at once: the stroke
 *   fades to grey, "no longer counts" replaces the time, and the count drops to 0.
 * - Who signed first stays hidden until this person has decided (the name isn't in the view).
 * - On phones the actions stick to the bottom of the screen.
 * - Send back with no question marks the field and says, out loud too, "Write what's wrong, or what should change."
 * - New in 0.4. A request a standing permission approved says so, with the permission and its owner, and has no stroke:
 *   no person signed it. It can still be rejected until it runs. One the permission couldn't approve says why.
 * - Undo shows only when undoView() says so and you pass onUndo. Never a fake one. It asks once: what the undo will do,
 *   then Confirm undo (neutral, never the filled primary). A pointer press in the first half second after either button
 *   appears is ignored, so a double press can't undo; the keyboard and a deliberate press work.
 */

export type SignOffPanelProps = Omit<React.HTMLAttributes<HTMLElement>, "children" | "title"> & {
  view: ReviewView;
  /** "Approve payment". Names what happens. */
  approveLabel?: string;
  /** "expires in 3 h". */
  expiry?: string;
  /** The server refused: its reason, in plain words. */
  refusal?: string;
  /** Offline, or a check is down: why nothing can be approved now. The request can still be read. */
  unavailable?: string;
  pending?: boolean;
  /** Start with an answer already given (docs and tests). */
  defaultAnswer?: Answer;
  onSign?: (signed: { revision: number; fingerprint: string; answer: Answer }) => void;
  onWithdraw?: (revision: number) => void;
  onReject?: (revision: number, reason: string) => void;
  onSendBack?: (revision: number, question: string) => void;
  /** ISO time → "14:58". Default: the UTC hours and minutes. */
  formatTime?: (iso: string) => string;
  /** New in 0.4. ISO time → "10 Dec, 15:31", for the undo window. Default: UTC. */
  formatDate?: (iso: string) => string;
  /** New in 0.4. From undoView() in lib/review-undo. */
  undo?: UndoView;
  /** New in 0.4. Run the undo on your server with undo(). There's no Undo button without it. */
  onUndo?: () => void;
  /** New in 0.4. Show the receipt (print it or export the JSON). */
  onReceipt?: () => void;
  titleAs?: "h2" | "h3";
};

const hhmm = (iso: string) => iso.slice(11, 16);
const dayTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "UTC" }).format(new Date(iso));
const EMPTY = "Write what’s wrong, or what should change.";
// Unavailable, but still focusable: `disabled` would drop the keyboard focus of somebody who is on the button.
const OFF = { "aria-disabled": true, "data-unavailable": "", className: "cursor-not-allowed bg-surface-hover text-text-disabled enabled:hover:bg-surface-hover enabled:active:bg-surface-hover", onClick: () => undefined } as const;

export function SignOffPanel({ view: latest, approveLabel = "Approve", expiry, refusal, unavailable, pending = false, defaultAnswer, onSign, onWithdraw, onReject, onSendBack, formatTime = hhmm, formatDate = dayTime, undo, onUndo, onReceipt, titleAs: H = "h3", className, ...props }: SignOffPanelProps) {
  const id = React.useId();
  // Hold the version the person is reading. Same version: take updates (counts, outcome). New version: wait for them.
  const [held, setHeld] = React.useState(latest);
  const stale = held.id === latest.id && held.revision !== latest.revision;
  const view = stale ? held : latest;
  if (!stale && held !== latest) setHeld(latest);

  const [answer, setAnswer] = React.useState<Answer>(defaultAnswer ?? {});
  const [form, setForm] = React.useState<"reject" | "send-back" | null>(null);
  const [text, setText] = React.useState("");
  const [blank, setBlank] = React.useState(false); // Send back was pressed with no question
  const [drawn, setDrawn] = React.useState<number | null>(null);
  const version = `${view.id}:${view.revision}`;
  const [seen, setSeen] = React.useState(version);
  if (seen !== version) { setSeen(version); setAnswer({}); setForm(null); setText(""); setDrawn(null); }
  if (stale && (answer.picked || answer.confirmation || form)) { setAnswer({}); setForm(null); } // a changed request clears any confirmation

  const titleRef = React.useRef<HTMLHeadingElement>(null);
  const fieldRef = React.useRef<HTMLInputElement>(null);
  const approveRef = React.useRef<HTMLButtonElement>(null);
  const afterRef = React.useRef<HTMLParagraphElement>(null);
  const focusNext = React.useRef<React.RefObject<HTMLElement | null> | null>(null);
  const panelRef = React.useRef<HTMLElement>(null);
  // Focus follows this person's own action only. If the server refuses, or they've moved on, it stays where it is.
  React.useEffect(() => {
    const t = focusNext.current;
    if (refusal) { focusNext.current = null; return; }
    if (!t?.current) return;
    focusNext.current = null;
    const at = document.activeElement;
    if (!at || at === document.body || panelRef.current?.contains(at)) t.current.focus();
  });

  const { content, state } = view;
  const key = content.keyFact;
  const change = key?.changed;
  const open = state === "needs-review" && !view.mine;
  const permitted = !!view.permit && !view.signatures.length;
  const canStop = permitted && state === "approved" && !stale && !!onReject; // automation approved it: a person can still stop it before it runs
  const deciding = open && !view.blocked;
  const revealed = !open || !key || !!change || answer.picked !== undefined;
  const target = key?.choices.find((c) => c.value === key.value);
  const same = answer.picked === key?.value;
  const confirmation = change?.confirmations.find((c) => c.value === answer.confirmation);
  const ready = !key || (change ? !!confirmation?.confirms : same || answer.picked === "not-sure");
  const stuck = change ? confirmation?.confirms === false : answer.picked !== undefined && !ready;
  const line = !key ? null : change
    ? !confirmation ? "Your own statement, saved with your signature." : confirmation.confirms ? `Your signature will say “${confirmation.label.toLowerCase()}”.` : "Then it can’t be approved yet. Send it back and ask."
    : answer.picked === undefined ? "Pick what you expect. Then you’ll see what the request says." : same ? `Same. The request says: ${target?.label}.` : answer.picked === "not-sure" ? `The request says: ${target?.label}. Decide now, or send it back.` : `Different. The request says: ${target?.label}. Send it back, or pick again.`;
  const why = stale ? `${id}-stale` : unavailable ? `${id}-off` : `${id}-line`;
  const cannot = stale || !!unavailable || !ready;

  const pick = (value: string) => setAnswer((a) => ({ picked: value, firstPick: a.firstPick ?? (a.picked !== undefined && a.picked !== value ? a.picked : undefined) }));
  const closeForm = () => { focusNext.current = approveRef; setBlank(false); setForm(null); };
  const submit = () => { if (form === "reject") onReject?.(view.revision, text.trim()); else if (text.trim()) onSendBack?.(view.revision, text.trim()); else { setBlank(true); fieldRef.current?.focus(); return; } focusNext.current = afterRef; };
  const empty = form === "send-back" && blank && !text.trim();

  // A version can run while somebody is reading a newer one that arrived during the run.
  const ranOther = stale && latest.revision < view.revision;
  const news = state === "sent-back" ? `${view.proposedBy} answered` : ranOther ? `Version ${latest.revision} already ran` : "This request changed";
  const lost = ranOther || !view.signed ? "" : view.mine && view.signed === 1 ? "Your signature no longer counts." : view.signed === 1 ? "The signature on it no longer counts." : "The signatures on it no longer count.";
  const after = state === "approved" ? (stale ? "It has to be signed again." : permitted ? "It hasn’t run yet. You can still reject it." : "Signed. It hasn’t run yet.") : state === "executed" ? view.outcome : state === "not-executed" ? `It was approved, but it didn’t run: ${view.outcome}` : state === "rejected" ? `Nothing ran.${view.outcome ? ` Reason: ${view.outcome}` : ""}` : state === "expired" ? "Nobody finished signing in time. Nothing ran." : state === "sent-back" ? `You’ll see the answer as a new version. Nothing can run until then. The question: “${view.question}”` : view.mine ? (stale ? "Nothing has run." : "Nothing has run. A second person has to sign it too.") : null;

  return (
    <section ref={panelRef} aria-labelledby={`${id}-title`} data-sign-off-panel="" data-state={state} data-stale={stale || undefined} className={cn("font-cs-sans flex w-full max-w-[var(--cs-content-prose)] min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-md:p-cs-4", className)} {...props}>
      <div className="flex flex-wrap items-center gap-x-cs-2 gap-y-cs-1">
        {state === "proposed" ? null : <DecisionBadge state={state} />}
        <span className="text-data-xs text-text-secondary">{mixed(`${view.proposedBy} · version ${view.revision}${expiry && state === "needs-review" ? ` · ${expiry}` : ""}`)}</span>
        {view.needed === 2 ? <span className="text-label-s text-text-primary">{mixed(`${stale ? 0 : view.signed} of 2 signed`)}</span> : null}
      </div>
      <div className="flex flex-col gap-cs-1">
        <H id={`${id}-title`} ref={titleRef} tabIndex={-1} className="text-heading-3 text-balance text-text-primary outline-none">{content.title}</H>
        {open && view.reply ? <p className="text-body-s text-pretty text-text-secondary">{view.proposedBy} answered: “{view.reply}”</p> : content.consequence && open ? <p className="text-body-s text-pretty text-text-secondary">{content.consequence}</p> : null}
      </div>

      {open && view.notPermitted ? (
        <div data-not-permitted="" className="flex flex-col gap-cs-0-5 rounded-sm bg-status-neutral-bg p-cs-3">
          <p className="text-label-s text-text-primary">The permission didn’t approve this</p>
          <p className="text-body-s text-pretty text-text-primary">{mixed(view.notPermitted)}</p>
        </div>
      ) : null}

      {change ? (
        <div className="flex flex-col gap-cs-1 rounded-sm bg-surface-inset p-cs-3">
          <p className="text-label-m text-text-primary">{change.title}</p>
          <p className="font-cs-mono flex flex-wrap items-center gap-cs-2 text-data-m text-text-primary"><span className="text-text-secondary">{change.from}</span><ArrowRight aria-hidden="true" className="size-4 text-text-tertiary" strokeWidth={1.5} absoluteStrokeWidth /><span className="sr-only">changed to</span><span>{change.to}</span></p>
          <p className="text-body-s text-pretty text-status-attention-fg">{change.source}</p>
        </div>
      ) : null}

      <dl className="flex flex-col">
        {content.facts.filter((f) => !(f.key && change)).map((f) => (
          <div key={f.label} className="grid grid-cols-[96px_minmax(0,1fr)] items-baseline gap-cs-3 py-cs-1">
            <dt className="text-body-s text-text-tertiary">{f.label}</dt>
            <dd className={cn("min-w-0 text-body-s", f.key && !revealed ? "text-text-tertiary" : "text-text-primary")}>{f.key && !revealed ? "Shown after you answer" : mixed(f.value)}</dd>
          </div>
        ))}
      </dl>

      {deciding && key ? (
        <div role="group" aria-labelledby={`${id}-q`} className="flex flex-col gap-cs-1-5">
          <p id={`${id}-q`} className="text-label-m text-text-primary">{change ? change.question : key.question}</p>
          {change
            ? change.confirmations.map((c) => <AnswerOption key={c.value} label={c.label} on={answer.confirmation === c.value} disabled={stale} onClick={() => setAnswer({ confirmation: c.value })} />)
            : [...key.choices, { value: "not-sure", label: "I’m not sure", note: "Show me the facts" }].map((c) => {
                const you = answer.picked === c.value, it = revealed && c.value === key.value;
                return <AnswerOption key={c.value} label={c.label} note={c.note} on={you} tag={c.value === "not-sure" ? undefined : you && it ? "You and the request" : you ? "You" : it ? "The request" : undefined} disabled={stale} onClick={() => pick(c.value)} />;
              })}
          <p id={`${id}-line`} role="status" className="text-body-s text-pretty text-text-secondary max-md:min-h-[2lh]">{line}</p>
        </div>
      ) : null}

      {permitted ? (
        <div data-permit="" className="flex flex-col gap-cs-0-5 rounded-sm bg-surface-inset p-cs-3">
          <p className="text-label-m text-pretty text-text-primary">{mixed(`Approved by the permission ${view.permit!.title}, owned by ${view.permit!.owner}`)}</p>
          <p className="text-caption text-pretty text-text-tertiary">{mixed(`Permission version ${view.permit!.version} · ${formatTime(view.permit!.at)} · no person signed this request, so it has no signature of its own.`)}</p>
        </div>
      ) : null}

      {view.signatures.length || view.voided.length ? (
        <ul aria-label="Signatures" className="flex flex-col gap-cs-2">
          {view.signatures.map((s, i) => (
            <li key={i} data-voided={stale || undefined} className="flex flex-wrap items-center gap-x-cs-3 gap-y-cs-0-5">
              <span className={cn("text-label-m transition-colors duration-(--cs-motion-duration-slow) ease-standard reduce-motion:transition-none", stale ? "text-text-tertiary" : "text-text-primary")}>{s.name} signed</span>
              <StrokeMark second={i === 1} draw={drawn === i} className={stale ? "text-text-tertiary" : undefined} />
              <span className={cn("text-data-xs", stale ? "text-text-primary" : "text-text-tertiary")}>{stale ? "no longer counts" : mixed([s.confirmation?.toLowerCase(), s.how, formatTime(s.at)].filter(Boolean).join(" · "))}</span>
            </li>
          ))}
          {view.voided.map((s, i) => <li key={`v${i}`} className="text-body-s text-text-tertiary">{mixed(`${s.name} signed version ${s.revision} · no longer counts`)}</li>)}
        </ul>
      ) : null}

      {after ? <p ref={afterRef} tabIndex={-1} className="text-body-s text-pretty text-text-secondary outline-none">{after}</p> : null}
      {state === "executed" && undo && undo.state !== "none" ? <UndoControl undo={undo} onUndo={onUndo} formatDate={formatDate} formatTime={formatTime} /> : null}
      {onReceipt && (state === "executed" || state === "not-executed" || state === "rejected") ? <div><Button variant="ghost" label="Receipt" onClick={onReceipt} /></div> : null}
      {open && view.blocked ? <p className="text-body-s text-text-secondary">{view.blocked}</p> : null}
      {refusal ? <p role="alert" className="text-body-s text-pretty text-text-primary">{refusal}</p> : null}
      {deciding && unavailable ? <p id={`${id}-off`} className="text-body-s text-pretty text-text-secondary">{unavailable}</p> : null}

      {(deciding || canStop || (view.mine && state === "needs-review") || stale) ? (
        <div className="flex flex-col gap-cs-3 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-cs-4 max-md:-mb-cs-4 max-md:rounded-b-md max-md:bg-surface-overlay max-md:p-cs-4 max-md:inset-ring max-md:inset-ring-border-card">
          {(deciding || canStop) && form && !stale ? (
            <form className="flex flex-col gap-cs-2" onSubmit={(e) => { e.preventDefault(); submit(); }} onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); closeForm(); } }}>
              <Input ref={fieldRef} mono={false} label={form === "reject" ? "Reason (optional)" : "What do you need to know, or what should change?"} hint={form === "reject" ? "Saved in the history." : "It comes back as a new version. Not a rejection."} error={empty ? EMPTY : undefined} value={text} onChange={(e) => setText(e.target.value)} />
              <p role="status" className="sr-only">{empty ? EMPTY : ""}</p>
              <div className="flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
                <Button type="submit" variant={form === "send-back" ? "primary" : "secondary"} label={form === "reject" ? "Reject" : "Send back"} loading={pending} />
                <Button variant="ghost" label="Back" onClick={closeForm} />
              </div>
            </form>
          ) : canStop ? (
            <div className="flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1"><Button ref={approveRef} variant="secondary" label="Reject before it runs" {...(pending ? OFF : { onClick: () => { focusNext.current = fieldRef; setText(""); setBlank(false); setForm("reject"); } })} /></div>
          ) : deciding ? (
            <div className="flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1 max-md:[&>button:first-child]:basis-full">
              {cannot ? (
                <Button ref={approveRef} variant="secondary" label={approveLabel} aria-describedby={why} {...OFF} />
              ) : (
                <Button ref={approveRef} variant="primary" label={approveLabel} loading={pending} onClick={() => { setDrawn(view.signed); focusNext.current = afterRef; onSign?.({ revision: view.revision, fingerprint: view.fingerprint, answer }); }} />
              )}
              <Button variant="secondary" label="Reject" {...(stale || pending ? OFF : { onClick: () => { focusNext.current = fieldRef; setText(""); setBlank(false); setForm("reject"); } })} />
              <Button variant={stuck && !stale ? "primary" : "secondary"} label="Send back" {...(stale || pending ? OFF : { onClick: () => { focusNext.current = fieldRef; setText(""); setBlank(false); setForm("send-back"); } })} />
            </div>
          ) : view.mine && state === "needs-review" && !stale ? (
            <div className="flex max-md:[&>button]:h-11 max-md:[&>button]:flex-1"><Button variant="secondary" label="Withdraw my signature" loading={pending} onClick={() => { focusNext.current = titleRef; onWithdraw?.(view.revision); }} /></div>
          ) : null}
          {stale ? (
            <div className="flex flex-col items-start gap-cs-2 rounded-sm bg-surface-inset p-cs-3 max-md:-order-1">
              <div id={`${id}-stale`} className="flex flex-col gap-cs-0-5">
                <p className="text-label-m text-text-primary">{news}</p>
                <p className="text-body-s text-pretty text-text-secondary">{state === "sent-back" ? `It’s now version ${latest.revision}.` : ranOther ? `You’re looking at version ${view.revision}, which didn’t run.` : `You’re looking at version ${view.revision}. It can’t be signed any more.`}</p>
              </div>
              <Button variant="primary" label={`Show version ${latest.revision}`} onClick={() => { focusNext.current = titleRef; setHeld(latest); }} />
            </div>
          ) : null}
        </div>
      ) : null}
      <p role="status" className="sr-only">{stale ? `${news}.${lost ? ` ${lost}` : ""} Version ${latest.revision} is ready to show.` : ""}</p>
    </section>
  );
}

/**
 * Undo, in the state undoView() gives. The button exists only when it can work and the app passed onUndo. Undo asks once:
 * it shows what the undo will do (`undo.does`), then Confirm undo (a neutral button) runs it. That press is the person's
 * signature on the undo request.
 */
export function UndoControl({ undo, onUndo, formatDate, formatTime, size = "md", what }: { undo: UndoView; onUndo?: () => void; formatDate: (iso: string) => string; formatTime: (iso: string) => string; size?: "md" | "sm"; /** What it undoes, for button names in a list: "Refund order 7720" makes "Undo Refund order 7720". */ what?: string }) {
  const [asking, setAsking] = React.useState(false);
  const shown = React.useRef(0), confirmRef = React.useRef<HTMLButtonElement>(null), startRef = React.useRef<HTMLButtonElement>(null), regionRef = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => { shown.current = performance.now(); }, [undo.state, asking]);
  React.useEffect(() => { if (asking) confirmRef.current?.focus(); }, [asking]);

  // A double press could land on a button that just appeared: a pointer press in its first half second is ignored. Keyboard presses aren't.
  const tooSoon = (e: React.MouseEvent) => !!e.detail && performance.now() - shown.current < 500;
  const openAsk = (e: React.MouseEvent) => { if (!tooSoon(e)) setAsking(true); };
  // After Confirm undo the buttons go away: land on the undo's own region, so a screen reader hears what happens next.
  const confirm = (e: React.MouseEvent) => { if (tooSoon(e)) return; setAsking(false); onUndo?.(); requestAnimationFrame(() => regionRef.current?.focus()); };
  const cancel = () => { setAsking(false); requestAnimationFrame(() => startRef.current?.focus()); };
  const ask = (start: string, note: string) => asking ? (
    <div data-undo-confirm="" role="group" aria-label="Confirm the undo" className="flex w-full flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-3" onKeyDown={(e) => { if (e.key === "Escape") { e.preventDefault(); cancel(); } }}>
      <p className="text-label-m text-pretty text-text-primary">{mixed(undo.state === "available" || undo.state === "failed" ? undo.does ?? "This reverses what ran." : "")}</p>
      <p className="text-caption text-pretty text-text-tertiary">It runs as its own request, and Confirm undo is your signature on it.</p>
      <div className="flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
        <Button ref={confirmRef} variant="secondary" size={size} label="Confirm undo" aria-label={what ? `Confirm undo: ${what}` : undefined} onClick={confirm} />
        <Button variant="ghost" size={size} label="Keep it" onClick={cancel} />
      </div>
    </div>
  ) : <div className="flex flex-wrap items-center gap-x-cs-3 gap-y-cs-1"><Button ref={startRef} variant="secondary" size={size} label={start} aria-label={what ? `${start} ${what}` : undefined} onClick={openAsk} />{note ? <span className="text-caption text-text-tertiary">{mixed(note)}</span> : null}</div>;
  const body = (() => { switch (undo.state) {
    case "available": return onUndo ? <div data-undo="available" className="flex flex-col gap-cs-1">{ask("Undo", `You can undo it until ${formatDate(undo.until)}.`)}</div> : null;
    case "running": return <div data-undo="running" className="flex flex-col items-start gap-cs-1"><Button variant="secondary" size={size} label="Undoing…" loading /><p role="status" className="text-caption text-pretty text-text-tertiary">The undo is its own request, and it’s running. This stays Executed until the undo has really run.</p></div>;
    case "done": return <div data-undo="done" role="status" className="flex flex-col gap-cs-0-5"><p className="text-label-m text-text-primary">{mixed(`Undone by ${undo.by} · ${formatTime(undo.at)}`)}</p>{" "}<p className="text-caption text-pretty text-text-tertiary">It stays Executed and keeps its record. The undo has its own.</p></div>;
    case "failed": return (
      <div data-undo="failed" className="flex flex-col items-start gap-cs-2">
        <div role="alert" className="flex w-full flex-col gap-cs-0-5 rounded-sm bg-status-fault-bg p-cs-3"><p className="text-label-s text-status-fault-fg">The undo didn’t run</p><p className="text-body-s text-pretty text-text-primary">{mixed(`${undo.error}. It stays Executed.`)}</p></div>
        {undo.retry && onUndo ? ask("Try again", "Trying again makes a new undo request.") : null}
      </div>
    );
    case "too-late": case "not-yours": return <p data-undo={undo.state} className="text-body-s text-pretty text-text-secondary">{undo.reason}</p>;
    default: return null;
  } })();
  // One region for every state, so focus can land here after Confirm undo instead of falling back to the page.
  return body ? <div ref={regionRef} tabIndex={-1} data-undo-region="" className="outline-none">{body}</div> : null;
}

/** One answer to a question. A button, not a radio, so arrow keys never choose for somebody. */
export function AnswerOption({ label, note, on, tag, disabled, onClick }: { label: string; note?: string; on: boolean; tag?: string; disabled?: boolean; onClick: () => void }) {
  return (
    <button type="button" aria-pressed={on} aria-disabled={disabled || undefined} onClick={disabled ? undefined : onClick} className={cn("flex min-h-10 w-full items-center gap-cs-3 rounded-sm px-cs-3 py-cs-2 text-left max-md:min-h-12", on || tag ? "bg-surface-selected" : "bg-surface-inset not-aria-disabled:hover:bg-surface-hover", stateTransition, focusRing)}>
      <span aria-hidden="true" className={cn("size-4 shrink-0 rounded-full", on ? "border-[5px] border-text-primary" : "border-[1.5px] border-border-strong")} />
      <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-cs-2">
        <span className="text-label-m text-text-primary">{mixed(label)}</span>
        {note ? <span className="text-caption text-text-secondary"><span className="sr-only">, </span>{mixed(note)}</span> : null}
      </span>
      {tag ? <span className="shrink-0 rounded-pill bg-action-secondary-hover px-cs-2 py-cs-0-5 text-label-s text-text-primary"><span className="sr-only">, </span>{tag}</span> : null}
    </button>
  );
}

/** The record, newest first. States have their glyph; signatures and changes are events, so they get a plain dot. */
export function SignOffHistory({ items, title = "History", formatTime = hhmm, titleAs: H = "h3", className }: { items: ReviewView["history"]; title?: string; formatTime?: (iso: string) => string; titleAs?: "h2" | "h3"; className?: string }) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className={cn("font-cs-sans flex w-full min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-4 inset-ring inset-ring-border-card", className)}>
      <H id={id} className="text-heading-4 text-text-primary">{title}</H>
      <ol className="flex flex-col gap-cs-3">
        {items.map((h) => (
          <li key={h.id} className="flex gap-cs-2">
            {h.state ? <Glyph state={h.state} size={16} /> : <span aria-hidden="true" data-event-dot="" className="flex size-4 shrink-0 items-center justify-center"><span className="size-1.5 rounded-full bg-text-tertiary" /></span>}
            <span className="flex min-w-0 flex-col gap-cs-0-5">
              <span className={cn("text-label-m", h.state ? "text-text-primary" : "text-text-secondary")}>{mixed(h.text)}<span className="sr-only">, </span></span>
              <span className="text-data-xs text-pretty text-text-tertiary">{mixed(`${h.meta} · ${formatTime(h.at)}`)}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
