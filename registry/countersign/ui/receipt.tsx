"use client";

import * as React from "react";
import { cn, mixed } from "@/registry/countersign/lib/utils";
import { RECEIPT_NOTE, verifyReceipt, type Receipt as ReceiptData, type ReceiptCheck } from "@/registry/countersign/lib/review-receipt";
import { moneyOf } from "@/registry/countersign/lib/review-permission";
import { Button } from "@/registry/countersign/ui/button";
import { Glyph } from "@/registry/countersign/ui/glyph";
import { StrokeMark } from "@/registry/countersign/ui/countersign-stroke";

/*
 * Receipt. Figma: V2 › Stage D (D9 on screen, D10 printed). No page of its own: it's this view, a print style and a
 * JSON export. It's a record, not legal proof, and it says so on screen and on paper.
 *
 * - One A4 page for a normal request, black on white when printed. Status glyphs keep their meaning by shape alone.
 * - "Check the fingerprint" works the fingerprints out again from the receipt itself, with verifyReceipt(). That only
 *   shows the file agrees with itself, and it says so. Pass `verify` to check it against your store's copy; only then
 *   does it say "Matches the version that was signed". Either way it detects changes, not who signed.
 * - When printing, the buttons are hidden. Hide the rest of your page with print:hidden (or print only this element).
 */

export type ReceiptProps = Omit<React.HTMLAttributes<HTMLElement>, "title"> & {
  receipt: ReceiptData;
  /** ISO time → "9 Dec 2026, 15:31:04". Default: UTC. */
  formatDate?: (iso: string) => string;
  /** ISO time → "15:31:04", for the timeline. Default: UTC. */
  formatTime?: (iso: string) => string;
  /** Your own check, for example verifyReceipt(receipt, { review }) on your server. Default: the receipt checks itself. */
  verify?: (receipt: ReceiptData) => Promise<ReceiptCheck>;
  /** The file name for Download JSON. Default: receipt-<request id>.json */
  fileName?: string;
  /** Hide Print, Download and Check (for example inside your own toolbar). */
  hideActions?: boolean;
  titleAs?: "h1" | "h2";
};

const dateTime = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "UTC" }).format(new Date(iso));
const time = (iso: string) => iso.slice(11, 19);
const short = (fp: string) => `${fp.slice(0, 4)} ${fp.slice(4, 8)} ${fp.slice(8, 12)} ${fp.slice(12, 16)} … ${fp.slice(-8, -4)} ${fp.slice(-4)}`;

const PRINT = `@media print {
  @page { size: A4; margin: 14mm; }
  [data-receipt] { color: #000 !important; background: #fff !important; box-shadow: none !important; padding: 0 !important; max-width: none !important; }
  [data-receipt] * { color: #000 !important; background: transparent !important; box-shadow: none !important; }
  [data-receipt] [data-receipt-box] { border: 1px solid #000; }
  [data-receipt] [data-receipt-actions] { display: none !important; }
  [data-receipt] section { break-inside: avoid; }
}`;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="flex flex-col gap-cs-1-5"><h3 className="text-overline text-text-tertiary uppercase">{title}</h3>{children}</section>;
}
function Pair({ k, children, mono }: { k: string; children: React.ReactNode; mono?: boolean }) {
  return <div className="grid grid-cols-[136px_minmax(0,1fr)] items-baseline gap-cs-3 max-md:grid-cols-[96px_minmax(0,1fr)]"><dt className="text-body-s text-text-secondary">{k}</dt><dd className={cn("min-w-0 text-pretty text-text-primary", mono ? "font-cs-mono text-data-s break-all" : "text-body-s")}>{children}</dd></div>;
}

export function Receipt({ receipt: r, formatDate = dateTime, formatTime = time, verify, fileName, hideActions, titleAs: H = "h2", className, ...props }: ReceiptProps) {
  const id = React.useId();
  const [check, setCheck] = React.useState<ReceiptCheck | null>(null);
  const shown = r.versions.find((v) => v.revision === r.decision.revision) ?? r.versions[r.versions.length - 1];
  const counted = r.signatures.filter((s) => s.status === "counts");
  const others = r.signatures.filter((s) => s.status !== "counts");
  const c = shown.content, p = r.permission, t = p?.terms;
  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(r, null, 2)], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName ?? `receipt-${r.request.id.replace(/[^\w.-]+/g, "-")}.json` });
    document.body.append(a); a.click(); a.remove(); URL.revokeObjectURL(url);
  };
  const limits = t && [t.limits.perUse !== undefined && `up to ${moneyOf(t.limits.perUse, t.limits.currency!)} each`, t.limits.total !== undefined && `${moneyOf(t.limits.total, t.limits.currency!)} in total`, `${t.limits.uses} uses`, `until ${formatDate(t.endsAt)}`].filter(Boolean).join(", ");
  return (
    <article aria-labelledby={`${id}-t`} data-receipt="" className={cn("font-cs-sans flex w-full max-w-[794px] min-w-0 flex-col gap-cs-5 rounded-md bg-surface-raised p-cs-10 inset-ring inset-ring-border-card max-md:p-cs-4", className)} {...props}>
      <style>{PRINT}</style>
      {hideActions ? null : (
        <div data-receipt-actions="" className="flex flex-wrap items-center gap-cs-2">
          <Button variant="secondary" size="sm" label="Print" onClick={() => window.print()} />
          <Button variant="secondary" size="sm" label="Download JSON" onClick={download} />
          <Button variant="ghost" size="sm" label="Check the fingerprint" onClick={async () => setCheck(await (verify ?? verifyReceipt)(r))} />
          <p role="status" className="basis-full text-body-s text-pretty text-text-primary empty:hidden">{check ? [check.text.replace(/\.?$/, "."), ...check.problems, check.why, check.ok && check.against === "store" ? "It doesn’t show who signed." : null].filter(Boolean).join(" ") : ""}</p>
        </div>
      )}

      <header className="flex flex-wrap items-start justify-between gap-x-cs-4 gap-y-cs-1">
        <div className="flex min-w-0 flex-col gap-cs-0-5"><H id={`${id}-t`} tabIndex={-1} className="text-heading-2 text-text-primary outline-none">Receipt</H><p className="text-body-s text-text-secondary">{mixed(`${r.request.id} · ${c.title}`)}</p></div>
        <p className="text-label-s text-text-primary">This is a record, not legal proof.</p>
      </header>

      <Section title="What was asked">
        <dl className="flex flex-col gap-cs-1">
          <Pair k="Request">{mixed(`${r.request.id} · version ${shown.revision} of ${r.versions.length}`)}</Pair>
          <Pair k="Proposed by">{mixed(`${r.request.proposedBy}${r.timeline[0] ? ` · ${formatDate(r.timeline[0].at)}` : ""}`)}</Pair>
          {r.request.requestedBy ? <Pair k="Asked for by">{mixed(r.request.requestedBy)}</Pair> : null}
        </dl>
      </Section>

      <Section title={`What was shown, version ${shown.revision}`}>
        <dl className="flex flex-col gap-cs-1">
          {c.facts.map((f) => <Pair key={f.label} k={f.label}>{mixed(f.value)}</Pair>)}
          {c.check ? <Pair k="Check">{mixed(`${c.check.rule} · ${c.check.passed ? "passed" : "didn’t pass"}`)}</Pair> : null}
          {c.consequence ? <Pair k="If it runs">{mixed(c.consequence)}</Pair> : null}
          <Pair k="Fingerprint" mono>{short(shown.fingerprint)}</Pair>
        </dl>
      </Section>

      <Section title="Who approved it, and what that covers">
        {counted.length ? (
          <ul className="flex flex-col gap-cs-2">
            {counted.map((s, i) => (
              <li key={i} data-receipt-box="" className="flex flex-col gap-cs-1 rounded-sm bg-surface-inset p-cs-3">
                <StrokeMark second={i === 1} />
                <p className="text-label-s text-text-primary">{mixed(`${s.name} signed · ${formatDate(s.at)}`)}</p>
                <p className="text-caption text-pretty text-text-secondary">{mixed(`Covers ${r.request.id}, version ${s.revision}, fingerprint ${short(s.fingerprint)}.${s.keyFact ? ` Asked “${s.keyFact.question}”: ${s.keyFact.confirmation ?? s.keyFact.picked ?? "no answer"}.` : ""}${s.group ? ` Signed in a group, ${s.group.opened ? "opened" : "not opened"}.` : ""}`)}</p>
              </li>
            ))}
          </ul>
        ) : p ? (
          <>
            <p className="text-body-s text-pretty text-text-primary">{mixed(`Approved by the permission ${p.title}, version ${p.version}, owned by ${p.owner.name}. No person signed this request, so it has no signature of its own.`)}</p>
            <div data-receipt-box="" className="flex flex-col gap-cs-1 rounded-sm bg-surface-inset p-cs-3">
              {p.signed ? <><StrokeMark /><p className="text-label-s text-text-primary">{mixed(`${p.signed.name} signed the permission · ${formatDate(p.signed.at)}`)}</p></> : null}
              <p className="text-caption text-pretty text-text-secondary">{mixed(`Covers permission ${p.id}, version ${p.version}, fingerprint ${short(p.fingerprint)}${t ? `: ${t.action} that passed “${t.rule}”, ${limits}` : ""}.${p.use ? ` This was use ${p.use}.` : ""}${p.note ? ` ${p.note}` : ""}`)}</p>
            </div>
          </>
        ) : <p className="text-body-s text-text-secondary">Nobody has approved it.</p>}
        {others.length ? <ul className="flex flex-col gap-cs-0-5">{others.map((s, i) => <li key={i} className="text-body-s text-pretty text-text-secondary">{mixed(`${s.name} signed version ${s.revision} · ${s.status === "withdrawn" ? "withdrawn" : "no longer counts: the request changed after it"}`)}</li>)}</ul> : null}
      </Section>

      {r.outcome || r.undo ? (
        <Section title="What ran">
          <dl className="flex flex-col gap-cs-1">
            {r.outcome ? <Pair k={r.outcome.state === "executed" ? "Executed" : "Didn’t run"}>{mixed(`${formatDate(r.outcome.at)} · ${r.outcome.text}`)}</Pair> : null}
            {r.undo ? <Pair k={r.undo.state === "done" ? "Undone" : "Undo failed"}>{mixed(`${formatDate(r.undo.at)} by ${r.undo.by}${r.undo.state === "done" ? ` · its own record: ${r.undo.id}` : ` · ${r.undo.error}. It stays Executed.`}`)}</Pair> : null}
          </dl>
        </Section>
      ) : null}

      <Section title="Timeline">
        <ol className="flex flex-col gap-cs-1">
          {r.timeline.map((e, i) => (
            <li key={i} className="grid grid-cols-[72px_16px_minmax(0,1fr)] items-baseline gap-cs-2">
              <span className="font-cs-mono text-data-s text-text-secondary">{formatTime(e.at)}</span>
              {e.state ? <Glyph state={e.state} size={12} className="self-center" /> : <span aria-hidden="true" />}
              <span className="text-body-s text-pretty text-text-primary">{mixed(`${e.text}${e.meta ? ` · ${e.meta}` : ""}`)}</span>
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Check">
        <p className="text-body-s text-pretty text-text-secondary">The fingerprints show whether what was shown, and what each signature covers, changed after it was signed. They don’t show who signed: that rests on your sign-in. Names and times aren’t in them, so compare with your own store to be sure.</p>
      </Section>

      <footer className="text-caption text-pretty text-text-tertiary">{mixed(`Exported ${formatDate(r.exportedAt)} · countersign-receipt, format ${r.version} · ${RECEIPT_NOTE}`)}</footer>
    </article>
  );
}
