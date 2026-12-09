"use client";

/*
 * Should the agent stop asking? The refund demo ends with "learn which rules to write": this is where the rule gets
 * written. Draft a standing permission, see what it would have done in the last 30 days (including the 5 refunds from the
 * tracking outage), sign it, watch new refunds go through it or come back, then undo one and open its receipt.
 * Everything runs on the real core (lib/review-permission, review-undo, review-receipt), in the browser. Fictional.
 */
import * as React from "react";
import Link from "next/link";
import { RotateCcw } from "lucide-react";
import { cn, focusRing, mixed } from "@/registry/countersign/lib/utils";
import { DECISION } from "@/registry/countersign/lib/decision";
import { runOnce, viewFor, type Review } from "@/registry/countersign/lib/review";
import { applyPermission, draftPermission, permissionsIn, permissionView, previewPermission, signPermission, updatePermission, pausePermission, resumePermission, revokePermission, type PermissionTerms, type PermissionView } from "@/registry/countersign/lib/review-permission";
import { undo, undoView, type UndoView } from "@/registry/countersign/lib/review-undo";
import { receiptOf, type Receipt as ReceiptData } from "@/registry/countersign/lib/review-receipt";
import { PermissionDraft, PermissionPanel } from "@/registry/countersign/ui/permission-panel";
import { Receipt } from "@/registry/countersign/ui/receipt";
import { Button } from "@/registry/countersign/ui/button";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { SAM } from "@/docs/demos/payment-data";
import { arrive, at, contentOf, NOW, newWorld, past, RANGES, startTerms, STREAM, titleFor, type World } from "@/docs/demos/permission-data";

export function PermissionDemo() {
  const [run, setRun] = React.useState(0);
  return <Story key={run} onReset={() => setRun((n) => n + 1)} />;
}

// Reduced motion (the system setting, or Display › Motion on this site): the refunds arrive at once.
const quick = () => typeof window !== "undefined" && (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !!document.querySelector("[data-motion=reduce]"));
const pause = (ms: number) => new Promise((r) => setTimeout(r, quick() ? 0 : ms));
const hhmm = (iso: string) => iso.slice(11, 16);
const ID = "late-refunds";

type Row = { review: Review; undo: UndoView };

function Story({ onReset }: { onReset: () => void }) {
  const [w] = React.useState<World>(newWorld);
  const [terms, setTerms] = React.useState<PermissionTerms>(startTerms);
  const preview = React.useMemo(() => previewPermission(terms, past, { now: NOW }), [terms]);
  const [view, setView] = React.useState<PermissionView>();
  const [rows, setRows] = React.useState<Row[]>([]);
  const [busy, setBusy] = React.useState<string>();
  const [streaming, setStreaming] = React.useState(false);
  const [receipt, setReceipt] = React.useState<ReceiptData>();
  const [refusal, setRefusal] = React.useState<string>();
  const [clock, setClock] = React.useState(at(1));
  const panelRef = React.useRef<HTMLDivElement>(null), receiptRef = React.useRef<HTMLDivElement>(null);

  const look = async (now: string, running?: string) => {
    const p = await w.permissions.load(ID);
    const reviews = (await Promise.all(STREAM.map(([o]) => w.reviews.load(`refund-${o}`)))).filter((r): r is Review => !!r);
    const finishedAt = (id: string) => reviews.find((r) => r.id === id)?.events.find((e) => e.type === "executed" || e.type === "not-executed")?.at;
    if (p) setView(permissionView(p, SAM, now, "UTC", { finishedAt }));
    setRows(reviews.map((review) => ({ review, undo: undoView(review, SAM, now, { running: running === review.id }) })));
    setClock(now);
  };

  const sign = async () => {
    const t = { ...terms, title: titleFor(terms.limits.perUse!) };
    const p = await draftPermission({ id: ID, terms: t, by: SAM.name, at: at(0) });
    await w.permissions.save(p, 0);
    const signed = await updatePermission(w.permissions, ID, (x) => signPermission(x, { by: SAM, version: 1, fingerprint: x.versions[0].fingerprint, at: at(0) }));
    if (!signed.ok) { setRefusal(signed.reason); return; }
    setRefusal(undefined);
    await look(at(1));
    requestAnimationFrame(() => document.getElementById("new-refunds")?.focus());
    setStreaming(true);
    for (const [n, item] of STREAM.entries()) { // new refunds arrive; each goes through the permission or comes back to Sam
      await pause(650);
      const r = await arrive(w, item, n), now = at(3 + n);
      const applied = await applyPermission(w, r.id, ID, now, "UTC");
      if (applied.ok && applied.permitted) await runOnce(w.reviews, r.id, { load: () => contentOf(w, r.id), claim: w.claim, now: () => now, permissions: permissionsIn(w.permissions, "UTC"), run: () => "ok", describe: () => `Refunded ${r.versions[0].content.facts[1].value} to the card` });
      await look(now);
    }
    setStreaming(false);
  };

  const undoIt = async (id: string) => {
    setBusy(id); await look(at(12), id);
    await pause(900);
    const order = Number(id.split("-")[1]);
    const out = await undo(w.reviews, id, { by: SAM, claim: w.claim, now: () => at(12), content: () => ({ action: { name: "refunds.reverse", input: { order } } }), run: () => "reversed", describe: () => "Refund reversed" });
    setRefusal(out.ok ? undefined : out.reason);
    setBusy(undefined); await look(at(12));
  };
  const showReceipt = async (id: string) => {
    setReceipt(receiptOf((await w.reviews.load(id))!, { now: at(13), permission: await w.permissions.load(ID) }));
    requestAnimationFrame(() => { receiptRef.current?.scrollIntoView({ block: "start" }); receiptRef.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true }); });
  };
  const change = async (f: Parameters<typeof updatePermission>[2]) => { const r = await updatePermission(w.permissions, ID, f); setRefusal(r.ok ? undefined : r.reason); await look(clock); };

  const under50 = terms.limits.perUse === 5000 && terms.limits.total! <= 50000;
  const undone = rows.find((r) => r.undo.state === "done");
  const guide: [string, string] = receipt ? ["End", "The receipt names the permission and who signed it. The refund has no signature of its own. Print it, or download the JSON."]
    : undone ? ["3 of 3", "Undone: the undo is its own request, and the refund stays Executed. Now open its receipt."]
    : view && !streaming ? ["3 of 3", "3 went through without asking you. 2 came back, each with the reason. Undo one, then open its receipt."]
    : view ? ["2 of 3", "New refunds arrive. The ones that fit go through on their own, with no signature."]
    : under50 ? ["1 of 3", `Now it reads Late refunds under $50. ${preview.laterSentBack ? `It would still have approved ${preview.laterSentBack} refunds that were later sent back.` : "None of the refunds it would have approved were sent back."} Sign it if you’d still let it run.`]
    : ["1 of 3", "Move the limits until it reads Late refunds under $50, and watch what it would have done."];

  return (
    <div className="mx-auto flex max-w-[1280px] flex-col gap-cs-4 px-cs-4 py-cs-6 md:px-cs-8">
      <header className="flex flex-col gap-cs-1 print:hidden">
        <div className="flex items-start justify-between gap-cs-3">
          <h1 className="text-heading-1 text-balance text-text-primary max-md:text-heading-2">Should the agent stop asking?</h1>
          <Button variant="ghost" size="sm" icon={RotateCcw} showIcon label="Reset" aria-label="Reset demo" className="-mr-cs-3 shrink-0" onClick={onReset} />
        </div>
        <p className="text-body-s text-pretty text-text-secondary">After the 14 refunds, write the rule: let the agent refund late parcels on its own, within limits. You’re Sam, it’s Friday 18:02, and everything here is fictional.</p>
      </header>

      <div data-guide="" className="flex min-h-14 flex-wrap items-center justify-between gap-x-cs-4 gap-y-cs-2 rounded-md bg-surface-raised px-cs-4 py-cs-2 inset-ring inset-ring-border-card max-md:sticky max-md:top-14 max-md:z-20 max-md:bg-surface-overlay print:hidden">
        <p role="status" className="min-w-0 flex-1 basis-[200px] text-body-m text-pretty text-text-primary"><span className="text-text-tertiary">{guide[0]} · </span>{guide[1]}</p>
        {receipt ? <Button variant="secondary" label="Try again" onClick={onReset} /> : null}
      </div>

      {!view ? (
        <PermissionDraft titleAs="h2" className="print:hidden" terms={{ ...terms, title: titleFor(terms.limits.perUse!) }} onChange={setTerms} preview={preview} who="the support agent" doing="issue refunds" ranges={RANGES} now={NOW} timeZone="UTC" refusal={refusal} onSign={sign} />
      ) : (
        <div className="grid items-start gap-cs-6 print:hidden lg:grid-cols-[minmax(0,520px)_minmax(0,1fr)]">
          <div ref={panelRef} className="[&_h2]:outline-none" tabIndex={-1}>
            <PermissionPanel titleAs="h2" view={view} justSigned refusal={refusal} timeZone="UTC"
              onPause={() => change((p) => pausePermission(p, { by: SAM, at: clock }))}
              onResume={() => change((p) => resumePermission(p, { by: SAM, at: clock }))}
              onRevoke={() => change((p) => revokePermission(p, { by: SAM, at: clock }))} />
          </div>
          {/* On a phone the new refunds come first: that's where things happen after signing. */}
          <section aria-labelledby="new-refunds" className="flex min-w-0 flex-col gap-cs-2 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-lg:order-first max-md:p-cs-4">
            <h2 id="new-refunds" tabIndex={-1} className="scroll-mt-32 text-heading-4 text-text-primary outline-none">New refunds</h2>
            {rows.length ? (
              <ul aria-label="New refunds" className="flex flex-col">
                {rows.map(({ review, undo: u }) => <RefundRow key={review.id} review={review} undo={u} now={clock} busy={busy === review.id} onUndo={() => undoIt(review.id)} onReceipt={() => showReceipt(review.id)} />)}
              </ul>
            ) : <p className="text-body-s text-text-secondary">Waiting for the next refund…</p>}
            <p className="text-caption text-pretty text-text-tertiary">The limits are checked as each refund runs, not when it arrives, so two at once can’t both fit under what’s left.</p>
          </section>
        </div>
      )}

      {receipt ? <div ref={receiptRef} className="scroll-mt-28 [&_h2]:outline-none"><Receipt receipt={receipt} /></div> : null}

      <p className="max-w-[680px] text-body-s text-pretty text-text-tertiary print:hidden">
        This page runs the rules in your browser. In a real app they run on your server, where authorize() checks the permission as each refund runs. <Link href="/standing-permission" className={cn("rounded-sm text-accent-text underline", focusRing)}>How it works, and what it can’t do</Link>
      </p>
    </div>
  );
}

function RefundRow({ review, undo: u, now, busy, onUndo, onReceipt }: { review: Review; undo: UndoView; now: string; busy: boolean; onUndo: () => void; onReceipt: () => void }) {
  const v = viewFor(review, SAM, now), amount = v.content.facts[1]?.value;
  const note = v.permit && !v.signatures.length ? `Approved by the permission, not a person · ${hhmm(review.events.find((e) => e.type === "permitted")!.at)}` : v.notPermitted ? `Back to you: ${v.notPermitted.replace(/ A person has to review it\.$/, "")}` : DECISION[v.state].label;
  return (
    <li data-refund={review.id} data-state={v.state} className="flex flex-col gap-cs-2 border-b border-border-subtle py-cs-3 last:border-b-0">
      <div className="flex items-center gap-cs-3">
        <Glyph state={v.state} size={16} /><span className="sr-only">{DECISION[v.state].label}, </span>
        <span className="flex min-w-0 flex-1 flex-col gap-cs-0-5"><span className="text-label-m text-text-primary">{mixed(v.content.title)}<span className="sr-only">, </span></span><span className="text-caption text-pretty text-text-tertiary">{mixed(note)}</span></span>
        <span className="font-cs-mono shrink-0 text-data-s text-text-primary"><span className="sr-only">, </span>{amount}</span>
      </div>
      {v.state === "executed" ? (
        <div className="flex flex-wrap items-center gap-x-cs-3 gap-y-cs-1 pl-cs-7">
          {u.state === "available" ? <Button variant="secondary" size="sm" label="Undo" aria-label={`Undo ${v.content.title}`} onClick={onUndo} /> : null}
          {busy || u.state === "running" ? <Button variant="secondary" size="sm" label="Undoing…" loading /> : null}
          {u.state === "done" ? <span role="status" className="text-label-s text-text-primary">{mixed(`Undone by ${u.by} · ${hhmm(u.at)}. It stays Executed.`)}</span> : null}
          {u.state === "failed" ? <span role="alert" className="text-label-s text-status-fault-fg">{mixed(`The undo didn’t run: ${u.error}`)}</span> : null}
          <Button variant="ghost" size="sm" label="Receipt" aria-label={`Receipt for ${v.content.title}`} onClick={onReceipt} />
        </div>
      ) : null}
    </li>
  );
}
