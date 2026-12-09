"use client";

import * as React from "react";
import { ChevronRight } from "lucide-react";
import { cn, focusRing, mixed } from "@/registry/countersign/lib/utils";
import { dayOf, moneyOf, type PermissionState, type PermissionTerms, type PermissionView, type Preview } from "@/registry/countersign/lib/review-permission";
import { Badge } from "@/registry/countersign/ui/badge";
import { Button } from "@/registry/countersign/ui/button";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { StrokeMark } from "@/registry/countersign/ui/countersign-stroke";

/*
 * Permission panel. Figma: V2 › Stage D (D1 to D6). A standing permission, from the draft to the end.
 * The rules live in lib/review-permission and on your server: these components only show a view and pass on actions.
 *
 * - PermissionDraft: the limits, the end date (30 days at most) and, beside them, what the draft would have approved
 *   in the past. The ones later sent back come first. It says it's a look at the past, not a promise. The summary above
 *   Sign repeats the limits in words, and the bad ones. On a phone, the past comes before the Sign button.
 * - PermissionPanel: signed, in force, near a limit, paused, used up, ended, revoked. The owner's signature has the
 *   stroke; the requests it approves don't. "Used 12 of 50 · $380.00 of $500.00 · ends 8 January" is always shown.
 * - Anyone can pause it. Only the owner can resume, change or revoke it, and the buttons follow `view.can`.
 */

const LABEL: Record<PermissionState, string> = { draft: "Draft · not signed", "in-force": "In force", paused: "Paused", "used-up": "Used up", ended: "Ended", revoked: "Revoked" };
const hhmm = (iso: string) => iso.slice(11, 16);

function Meter({ value, warn }: { value: number; warn?: boolean }) {
  return <div aria-hidden="true" className="h-1 w-full overflow-hidden rounded-full bg-surface-track"><div className={cn("h-full rounded-full", warn ? "bg-status-attention-fg" : "bg-text-primary")} style={{ width: `${Math.round(Math.min(1, value) * 100)}%` }} /></div>;
}
const Row = ({ k, children }: { k: string; children: React.ReactNode }) => (
  <div className="grid grid-cols-[88px_minmax(0,1fr)] items-baseline gap-cs-3 py-cs-0-5"><dt className="text-body-s text-text-tertiary">{k}</dt><dd className="min-w-0 text-body-s text-pretty text-text-primary">{children}</dd></div>
);
const Box = ({ title, children, tone = "neutral", ...props }: { title: string; children: React.ReactNode; tone?: "neutral" | "attention" } & React.HTMLAttributes<HTMLDivElement>) => (
  <div {...props} className={cn("flex flex-col gap-cs-0-5 rounded-sm p-cs-3", tone === "attention" ? "bg-status-attention-bg" : "bg-status-neutral-bg")}>
    <p className={cn("text-label-s", tone === "attention" ? "text-status-attention-fg" : "text-text-primary")}>{mixed(title)}</p>
    <div className="text-body-s text-pretty text-text-primary">{children}</div>
  </div>
);

// ---------- draft ----------

export type LimitRange = { min: number; max: number; step: number };
export type PermissionDraftProps = Omit<React.HTMLAttributes<HTMLElement>, "onChange" | "title"> & {
  terms: PermissionTerms;
  /** Your app keeps the draft. Moving a limit calls this with the new terms. */
  onChange?: (terms: PermissionTerms) => void;
  /** previewPermission() for these terms. */
  preview?: Preview;
  /** Who it lets act: "the refund agent". */
  who?: string;
  /** What it lets them do, in words: "issue refunds". Default: the action's name. */
  doing?: string;
  /** Slider ranges, in the smallest unit for amounts. */
  ranges?: { perUse?: LimitRange; total?: LimitRange; uses?: LimitRange; days?: LimitRange };
  /** When it would be signed (now), for the end date slider. */
  now: string;
  /** How many past requests to list before "Show N more". Default 5. */
  show?: number;
  /** A line under the preview's numbers, announced with them: what they mean. */
  note?: React.ReactNode;
  refusal?: string;
  pending?: boolean;
  onSign?: () => void;
  onCancel?: () => void;
  timeZone?: string;
  titleAs?: "h2" | "h3";
};

function Slider({ label, value, text, range, onChange, describedBy }: { label: string; value: number; text: string; range: LimitRange; onChange?: (v: number) => void; describedBy?: string }) {
  const id = React.useId();
  return (
    <div className="flex min-w-0 flex-col gap-cs-1">
      <div className="flex items-baseline justify-between gap-cs-2"><label htmlFor={id} className="text-label-m text-text-primary">{label}</label><span aria-hidden="true" className="text-label-m tabular-nums text-text-primary">{text}</span></div>
      <input id={id} type="range" min={range.min} max={range.max} step={range.step} value={value} aria-valuetext={text} aria-describedby={describedBy} disabled={!onChange} onChange={(e) => onChange?.(Number(e.target.value))}
        className={cn("h-11 w-full cursor-pointer accent-[var(--cs-text-primary)] disabled:cursor-default", focusRing)} />
    </div>
  );
}

export function PermissionDraft({ terms, onChange, preview, who = "the agent", doing, ranges = {}, now, show = 5, note, refusal, pending, onSign, onCancel, timeZone, titleAs: H = "h3", className, ...props }: PermissionDraftProps) {
  const id = React.useId(), l = terms.limits, cur = l.currency, money = (v: number) => (cur ? moneyOf(v, cur) : String(v));
  const noun = terms.noun ?? { one: "request", many: "requests" };
  const days = Math.max(1, Math.round((Date.parse(terms.endsAt) - Date.parse(now)) / 86_400_000));
  const set = (limits: Partial<PermissionTerms["limits"]>) => onChange?.({ ...terms, limits: { ...l, ...limits } });
  const [all, setAll] = React.useState(false);
  const list = preview ? (all ? preview.covered : preview.covered.slice(0, Math.max(show, preview.laterSentBack))) : [];
  const ends = dayOf(terms.endsAt, timeZone);
  const sentence = `Your signature lets ${who} go ahead with up to ${l.uses} ${l.uses === 1 ? noun.one : noun.many}${cur ? `, at most ${money(l.perUse!)} each and ${money(l.total!)} in total` : ""}, until ${ends}, without asking. Each one gets no signature of its own.`;
  const bad = preview?.laterSentBack ? ` In the last ${Math.round((Date.parse(preview.to) - Date.parse(preview.from)) / 86_400_000)} days it would also have approved the ${preview.laterSentBack} ${preview.laterSentBack === 1 ? noun.one : noun.many} that ${preview.laterSentBack === 1 ? "was" : "were"} later sent back.` : "";
  return (
    <section aria-labelledby={`${id}-t`} data-permission-draft="" className={cn("font-cs-sans grid w-full min-w-0 gap-cs-4 md:grid-cols-[minmax(0,520px)_minmax(0,1fr)] md:items-start", className)} {...props}>
      <div className="flex min-w-0 flex-col gap-cs-4 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-md:p-cs-4 md:row-span-1">
        <Badge size="sm" label={LABEL.draft} className="self-start" />
        <div className="flex flex-col gap-cs-1">
          <H id={`${id}-t`} className="text-heading-3 text-balance text-text-primary">{terms.title}</H>
          <p className="text-body-s text-pretty text-text-secondary">{mixed(doing ? `Lets ${who} ${doing} that passed “${terms.rule}”, without asking you each time.` : `Lets ${who} do ${terms.action} for requests that passed “${terms.rule}”, without asking you each time.`)}</p>
        </div>
        <div className="grid gap-cs-3">
          {cur ? <Slider label={`Largest ${noun.one}`} value={l.perUse!} text={money(l.perUse!)} range={ranges.perUse ?? { min: 500, max: Math.max(l.total!, 10000), step: 500 }} onChange={onChange && ((v) => set({ perUse: v, total: Math.max(v, l.total!) }))} /> : null}
          {cur ? <Slider label="Total" value={l.total!} text={money(l.total!)} range={ranges.total ?? { min: 1000, max: 100000, step: 1000 }} onChange={onChange && ((v) => set({ total: v, perUse: Math.min(v, l.perUse!) }))} /> : null}
          <Slider label="Uses" value={l.uses} text={String(l.uses)} range={ranges.uses ?? { min: 1, max: 100, step: 1 }} onChange={onChange && ((v) => set({ uses: v }))} />
          <Slider label="Ends" value={days} text={ends} range={ranges.days ?? { min: 1, max: 30, step: 1 }} describedBy={`${id}-days`} onChange={onChange && ((v) => onChange({ ...terms, endsAt: new Date(Date.parse(now) + v * 86_400_000).toISOString() }))} />
          <p id={`${id}-days`} className="-mt-cs-2 text-caption text-text-tertiary">30 days at most. It ends on its own.</p>
        </div>
        <dl><Row k="Owner">{mixed(terms.owner.name)}</Row></dl>
        <Box title="Never covered">Permanent actions, two-person actions, requests with a key fact to confirm, and requests with a failed or missing check. Those always go to a person, with the reason.</Box>
      </div>

      {preview ? (
        <section aria-labelledby={`${id}-p`} data-permission-preview="" className="flex min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-md:p-cs-4 md:row-span-2">
          <p className="text-overline text-text-tertiary uppercase">{mixed(`Last ${Math.round((Date.parse(preview.to) - Date.parse(preview.from)) / 86_400_000)} days · a look at the past, not a promise`)}</p>
          <div role="status" className="flex flex-col gap-cs-2"><h3 id={`${id}-p`} className="text-heading-3 text-pretty text-text-primary">{mixed(preview.summary)}</h3>{note ? " " : null}{note ? <div data-preview-note="" className="rounded-sm bg-status-attention-bg p-cs-3 text-body-s text-pretty text-text-primary">{note}</div> : null}</div>
          {list.length ? (
            <ul aria-label="What it would have approved" className="flex flex-col">
              {list.map((x) => (
                <li key={x.id} className="flex items-center gap-cs-3 py-cs-2">
                  <Glyph state={x.laterSentBack ? "sent-back" : "executed"} size={16} />
                  <span className="flex min-w-0 flex-1 flex-col gap-cs-0-5"><span className="text-label-m text-text-primary">{mixed(x.content.title)}<span className="sr-only">, </span></span><span className="text-caption text-pretty text-text-tertiary">{mixed(x.laterSentBack ? `Later sent back · ${x.laterSentBack}` : `Ran · ${dayOf(x.at, timeZone)}`)}</span></span>
                  {x.amountText ? <span className="font-cs-mono shrink-0 text-data-s text-text-primary"><span className="sr-only">, </span>{x.amountText}</span> : null}
                </li>
              ))}
            </ul>
          ) : null}
          {preview.covered.length > list.length ? <button type="button" onClick={() => setAll(true)} className={cn("min-h-6 self-start rounded-sm text-label-s text-accent-text underline-offset-2 hover:underline", focusRing)}>{mixed(`Show ${preview.covered.length - list.length} more`)}</button> : null}
          {preview.outside.length ? (
            <div className="flex flex-col gap-cs-0-5">
              <p className="text-label-s text-text-secondary">{mixed(`Not covered: ${preview.outside.reduce((n, o) => n + o.count, 0)}`)}</p>
              <ul className="flex flex-col">{preview.outside.map((o) => <li key={o.reason} className="text-body-s text-pretty text-text-secondary">{mixed(`${o.count} · ${o.reason.replace(/\.$/, "")}`)}</li>)}</ul>
            </div>
          ) : null}
          <p className="text-caption text-pretty text-text-tertiary">{preview.caveat}</p>
        </section>
      ) : null}

      <div className="flex min-w-0 flex-col gap-cs-3 md:px-cs-1">
        <p className="text-body-s text-pretty text-text-primary">{mixed(sentence + bad)}</p>
        {refusal ? <p role="alert" className="text-body-s text-pretty text-text-primary">{refusal}</p> : null}
        <div className="flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
          <Button variant="primary" label="Sign permission" loading={pending} {...(onSign ? { onClick: onSign } : { disabled: true })} />
          {onCancel ? <Button variant="ghost" label="Cancel" onClick={onCancel} /> : null}
        </div>
      </div>
    </section>
  );
}

// ---------- signed and after ----------

export type PermissionPanelProps = Omit<React.HTMLAttributes<HTMLElement>, "title"> & {
  view: PermissionView;
  refusal?: string;
  pending?: boolean;
  onPause?: () => void;
  onResume?: () => void;
  onRevoke?: () => void;
  /** Start a new version. It must be signed again; the current one stays in force until then. */
  onChange?: () => void;
  /** Show the waiting version so the owner can read and sign it. */
  onReviewDraft?: () => void;
  /** Draw the stroke once, right after signing. */
  justSigned?: boolean;
  /** How many uses to list. Default 5. */
  show?: number;
  formatTime?: (iso: string) => string;
  timeZone?: string;
  titleAs?: "h2" | "h3";
};

export function PermissionPanel({ view: v, refusal, pending, onPause, onResume, onRevoke, onChange, onReviewDraft, justSigned, show = 5, formatTime = hhmm, timeZone, titleAs: H = "h3", className, ...props }: PermissionPanelProps) {
  const id = React.useId();
  const warn = !!v.near;
  const actions: [string, (() => void) | undefined, boolean][] = [
    ["Resume", onResume, v.can.resume], ["Pause", onPause, v.can.pause], ["Change", onChange, v.can.change], ["Revoke", onRevoke, v.can.revoke],
  ];
  const visible = actions.filter(([, f, ok]) => f && ok);
  return (
    <section aria-labelledby={`${id}-t`} data-permission-panel="" data-state={v.state} className={cn("font-cs-sans flex w-full max-w-[var(--cs-content-prose)] min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-md:p-cs-4", className)} {...props}>
      <div className="flex flex-wrap items-center gap-x-cs-2 gap-y-cs-1">
        <Badge size="sm" label={`${LABEL[v.state]}${warn ? " · near a limit" : ""}`} />
        {v.version ? <span className="text-data-xs text-text-secondary">{mixed(`version ${v.version}`)}</span> : null}
      </div>
      <H id={`${id}-t`} className="text-heading-3 text-balance text-text-primary">{v.title}</H>
      <p className="text-label-m text-pretty text-text-primary">{mixed(v.usage)}</p>
      <Meter value={v.fullest} warn={warn} />
      {warn ? <Box tone="attention" title={`${v.near}`} data-near="">A request over what’s left comes to a person, with the reason. Nothing waits for the limit to come back.</Box> : null}
      {v.state === "paused" && v.paused ? <Box title={`Paused by ${v.paused.name} · ${formatTime(v.paused.at)}`}>New requests go to a person, with the reason. One that had already started finishes, and its record says so.{v.paused.reason ? ` “${v.paused.reason}”` : ""}</Box> : null}
      {v.state === "revoked" && v.revoked ? <Box title={`Revoked by ${v.revoked.name} · ${formatTime(v.revoked.at)}`}>{v.revoked.reason ? `“${v.revoked.reason}” ` : ""}It can’t be turned back on. Requests go to a person.</Box> : null}
      {v.state === "ended" ? <Box title="Ended on its end date">Requests now go to a person. Nothing waits for it to come back.</Box> : null}
      {v.state === "used-up" ? <Box title="Used up">{v.reason} Requests go to a person until it’s changed. A change is a new version, signed again.</Box> : null}
      {v.draft ? <Box title={`Version ${v.draft.version} waits for ${v.owner}’s signature`}>Version {v.version ?? 1} stays in force until then.{v.can.sign && onReviewDraft ? <> <button type="button" onClick={onReviewDraft} className={cn("rounded-sm text-label-s text-accent-text underline-offset-2 hover:underline", focusRing)}>{`Read and sign version ${v.draft.version}`}</button></> : null}</Box> : null}
      <dl className="flex flex-col">
        <Row k="Covers">{mixed(v.covers)}</Row>
        {v.each ? <Row k="Each">{mixed(v.each)}</Row> : null}
        <Row k="Owner">{mixed(v.owner)}</Row>
      </dl>
      {v.signed ? (
        <div className="flex flex-col gap-cs-1-5 rounded-sm bg-surface-inset p-cs-3">
          <StrokeMark draw={justSigned} />
          <p className="text-label-s text-text-primary">{mixed(`Signed by ${v.signed.name} · ${dayOf(v.signed.at, timeZone)}, ${formatTime(v.signed.at)} · version\u00a0${v.signed.version}`)}</p>
          <p className="text-caption text-pretty text-text-tertiary">The signature covers the permission. Requests it approves get no stroke.</p>
        </div>
      ) : null}
      {refusal ? <p role="alert" className="text-body-s text-pretty text-text-primary">{refusal}</p> : null}
      {visible.length ? (
        <div className="flex flex-wrap gap-cs-2 max-md:[&>button]:h-11 max-md:[&>button]:flex-1">
          {visible.map(([label, f], i) => <Button key={label} variant={i === 0 && label === "Resume" ? "primary" : i === 0 ? "secondary" : "ghost"} label={label} loading={pending && i === 0} onClick={f} />)}
        </div>
      ) : null}
      <p className="text-caption text-pretty text-text-tertiary">{mixed(`${v.state !== "revoked" && v.state !== "ended" ? `Anyone can pause it. Only ${v.owner} can resume, change or revoke it. ` : ""}A use counts from the moment it starts, so one that’s later undone still counts.`)}</p>
      {v.uses.length ? (
        <details className="group/uses">
          <summary className={cn("flex min-h-7 w-fit cursor-pointer list-none items-center gap-cs-2 rounded-sm max-md:min-h-11 [&::-webkit-details-marker]:hidden", focusRing)}><ChevronRight aria-hidden="true" className="size-4 text-text-tertiary group-open/uses:rotate-90" strokeWidth={1.5} absoluteStrokeWidth /><span className="text-label-m text-accent-text">{mixed(`Show the ${v.uses.length === 1 ? "use" : `${v.uses.length} uses`}`)}</span></summary>
          <ul className="mt-cs-2 flex flex-col">
            {v.uses.slice(0, show).map((u) => (
              <li key={u.request} className="flex items-baseline gap-cs-3 py-cs-1">
                <span className="flex min-w-0 flex-1 flex-col"><span className="text-label-m text-text-primary">{mixed(u.title)}</span><span className="text-caption text-text-tertiary">{mixed([`version ${u.version}`, formatTime(u.at), u.note].filter(Boolean).join(" · "))}</span></span>
                {u.amountText ? <span className="font-cs-mono text-data-s text-text-primary">{u.amountText}</span> : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
