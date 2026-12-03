"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { person } from "@/lib/decision";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel } from "@/components/ui/review-panel";
import { DiffView } from "@/components/ui/diff-view";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";

const REVIEWER = person("Sam Reyes");

/** Simulated clock: the screen opens at 14:21:00 and moves with the real seconds that pass. */
const OPENED_AT = 14 * 3600 + 21 * 60;
const SEGMENT_SIZE = 1237;
const OPTED_OUT = 37;
const RECIPIENTS = SEGMENT_SIZE - OPTED_OUT;
const LIMIT = 500;

const PROPOSED = { subject: "Your spring renewal offer", sendTime: "15:00" };

const fmt = (s: number) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
};
const num = (n: number) => n.toLocaleString("en-US");

type Phase = "needs-review" | "editing" | "approved" | "rejected";
type Applied = { subject: string; sendTime: string };

const INITIAL_TRAIL: TimelineEntry[] = [
  { id: "e-review", state: "needs-review", summary: `Send policy · ${num(RECIPIENTS)} recipients against a ${LIMIT} limit, over by ${num(RECIPIENTS - LIMIT)}`, actor: "Send policy", time: "14:17:08" },
  { id: "e-checks", state: "approved", summary: "Unsubscribe link and sender domain checks passed", actor: "Send checks", time: "14:17:07" },
  { id: "e-select", state: "approved", summary: `${num(RECIPIENTS)} recipients selected; ${OPTED_OUT} opted-out contacts excluded from “Spring renewal 2026”`, actor: "CRM agent", time: "14:17:06" },
  { id: "e-propose", state: "proposed", summary: `email.send_bulk · “${PROPOSED.subject}” to ${num(RECIPIENTS)} contacts at ${PROPOSED.sendTime}`, actor: "CRM agent", time: "14:17:05" },
  { id: "s-expired", state: "expired", summary: "SMS reminder · 80 contacts. No one reviewed it within 30 min. Nothing was sent", actor: "Review queue", time: "13:42:03" },
  { id: "s-review", state: "needs-review", summary: "SMS reminder · 80 contacts, review window 30 min", actor: "CRM agent", time: "13:12:03" },
  { id: "s-propose", state: "proposed", summary: "sms.send_bulk · reminder to 80 contacts", actor: "CRM agent", time: "13:12:02" },
];

function EmailPreview({ subject }: { subject: string }) {
  return (
    <div className="flex flex-col gap-cs-3 rounded-sm bg-surface-inset p-cs-4 inset-ring inset-ring-border-subtle">
      <dl className="grid grid-cols-[64px_minmax(0,1fr)] gap-x-cs-3 gap-y-cs-1 text-body-s">
        <dt className="text-text-tertiary">From</dt>
        <dd className="font-mono text-data-s text-text-primary">Harbor &amp; Pine &lt;hello@mail.harborpine.example&gt;</dd>
        <dt className="text-text-tertiary">To</dt>
        <dd className="font-mono text-data-s text-text-primary">{num(RECIPIENTS)} contacts · Spring renewal 2026</dd>
        <dt className="text-text-tertiary">Subject</dt>
        <dd className="text-label-m text-text-primary">{subject}</dd>
      </dl>
      <div className="flex flex-col gap-cs-3 rounded-sm bg-surface-base p-cs-5 text-body-m text-text-secondary inset-ring inset-ring-border-subtle">
        <p className="text-heading-4 text-text-primary">Hi {"{first_name}"},</p>
        <p>Your Harbor &amp; Pine plan is due to renew this spring. Renew early and keep your current plan and rate for another 12 months.</p>
        <p>Your renewal offer is ready in your account. It takes about two minutes to confirm.</p>
        <p className="text-text-primary underline underline-offset-2">Review my renewal offer</p>
        <p className="border-t border-border-subtle pt-cs-3 text-caption text-text-tertiary">
          You are receiving this because you have a Harbor &amp; Pine account. <span className="underline underline-offset-2">Unsubscribe</span> · Harbor &amp; Pine, 12 Quay Street, Example City
        </p>
      </div>
    </div>
  );
}

function Cell({ label, value, sub, attention }: { label: string; value: string; sub: string; attention?: boolean }) {
  return (
    <div className="flex flex-col gap-cs-0-5 rounded-sm bg-surface-inset p-cs-3 inset-ring inset-ring-border-subtle">
      <span className="text-overline uppercase text-text-tertiary">{label}</span>
      <span className={`font-mono text-data-l ${attention ? "text-status-attention-fg" : "text-text-primary"}`}>{value}</span>
      <span className="text-caption text-text-secondary">{sub}</span>
    </div>
  );
}

function EditForm({ now, current, onSave, onBack }: { now: number; current: Applied; onSave: (v: Applied) => void; onBack: () => void }) {
  const [subject, setSubject] = React.useState(current.subject);
  const [sendTime, setSendTime] = React.useState(current.sendTime);
  const [showErrors, setShowErrors] = React.useState(false);
  const subjectRef = React.useRef<HTMLInputElement>(null);
  React.useEffect(() => subjectRef.current?.focus(), []);

  const m = /^([01]\d|2[0-3]):([0-5]\d)$/.exec(sendTime.trim());
  const sendSeconds = m ? Number(m[1]) * 3600 + Number(m[2]) * 60 : null;
  const timeError = sendSeconds === null ? "Enter a time as HH:MM, for example 15:30." : sendSeconds <= now ? `Send time must be later than now (${fmt(now).slice(0, 5)}).` : undefined;
  const subjectError = subject.trim() ? undefined : "Enter a subject line.";
  const unchanged = subject.trim() === current.subject && sendTime.trim() === current.sendTime;

  return (
    <section aria-labelledby="edit-title" className="flex w-full min-w-0 flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 inset-ring inset-ring-border-subtle lg:w-panel-review lg:shrink-0">
      <h2 id="edit-title" className="text-heading-3 text-text-primary">Edit before running</h2>
      <p className="text-body-m text-text-secondary">Change the subject or the send time. Recipients come from the segment and can&rsquo;t be changed here. The original proposal stays in the log.</p>
      <Input ref={subjectRef} label="Subject" mono={false} value={subject} onChange={(e) => setSubject(e.target.value)} error={showErrors ? subjectError : undefined} />
      <Input label="Send time today" prefix="Today" suffix="24 h" unitLabel="24-hour time" value={sendTime} onChange={(e) => setSendTime(e.target.value)} hint="Format HH:MM. Must be later than now." error={showErrors ? timeError : undefined} />
      {showErrors && unchanged && !subjectError && !timeError ? <p role="alert" className="text-caption text-text-secondary">Nothing has changed. Change the subject or the send time, or go back.</p> : null}
      <p className="text-caption text-text-tertiary">Approving schedules the edited send to {num(RECIPIENTS)} contacts. Sent emails can&rsquo;t be recalled.</p>
      <div className="flex flex-wrap gap-cs-2">
        <Button
          variant="primary"
          label="Approve edited version"
          onClick={() => {
            setShowErrors(true);
            if (subjectError || timeError || unchanged) return;
            onSave({ subject: subject.trim(), sendTime: sendTime.trim() });
          }}
        />
        <Button variant="ghost" label="Back" onClick={onBack} />
      </div>
    </section>
  );
}

export default function Page() {
  const [phase, setPhase] = React.useState<Phase>("needs-review");
  const [applied, setApplied] = React.useState<Applied>(PROPOSED);
  const [edited, setEdited] = React.useState(false);
  const [signedAt, setSignedAt] = React.useState("");
  const [rejectReason, setRejectReason] = React.useState("");
  const [rejectedAt, setRejectedAt] = React.useState("");
  const [trail, setTrail] = React.useState<TimelineEntry[]>(INITIAL_TRAIL);
  const [signatureId, setSignatureId] = React.useState<string | undefined>();
  const [smsRequestedAt, setSmsRequestedAt] = React.useState<string | null>(null);

  const openedMs = React.useRef(0);
  React.useEffect(() => { openedMs.current = Date.now(); }, []);
  const nowSeconds = () => OPENED_AT + Math.floor((Date.now() - openedMs.current) / 1000);
  const stamp = () => fmt(nowSeconds());
  const push = (e: TimelineEntry) => setTrail((t) => [e, ...t]);
  const seq = React.useRef(0);
  const nextId = (p: string) => `${p}-${++seq.current}`;

  const focusReview = () => requestAnimationFrame(() => document.getElementById("email-review")?.focus());
  const backFromEdit = React.useRef(false);
  React.useEffect(() => {
    if (phase === "needs-review" && backFromEdit.current) { backFromEdit.current = false; focusReview(); }
  }, [phase]);

  const approve = () => {
    const t = stamp();
    const id = nextId("sig");
    setSignedAt(t);
    setSignatureId(id);
    setPhase("approved");
    push({ id, kind: "countersigned", state: "approved", signedBy: REVIEWER, time: t, summary: `Scheduled for ${applied.sendTime} to ${num(RECIPIENTS)} contacts` });
  };

  const saveEdit = (v: Applied) => {
    const t = stamp();
    const id = nextId("sig");
    const parts = [
      v.subject !== PROPOSED.subject ? `subject “${PROPOSED.subject}” → “${v.subject}”` : null,
      v.sendTime !== PROPOSED.sendTime ? `send time ${PROPOSED.sendTime} → ${v.sendTime}` : null,
    ].filter(Boolean);
    setApplied(v);
    setEdited(true);
    setSignedAt(t);
    setSignatureId(id);
    setPhase("approved");
    push({ id, kind: "countersigned", state: "edited", signedBy: REVIEWER, time: t, summary: `Edited before running: ${parts.join("; ")}` });
  };

  const cancelApproval = () => {
    const t = stamp();
    setApplied(PROPOSED);
    setEdited(false);
    setSignatureId(undefined);
    setPhase("needs-review");
    push({ id: nextId("cancel"), state: "needs-review", summary: `${REVIEWER.name} cancelled the scheduled send before it ran. Back in review as originally proposed`, actor: REVIEWER.name, time: t });
  };

  const reject = (reason: string) => {
    const t = stamp();
    setRejectReason(reason);
    setRejectedAt(t);
    setPhase("rejected");
    push({ id: nextId("rej"), state: "rejected", summary: `Rejected by ${REVIEWER.name}. Nothing was sent${reason ? `. Reason: ${reason}` : ""}`, actor: REVIEWER.name, time: t });
  };

  const requestSmsReview = () => {
    const t = stamp();
    setSmsRequestedAt(t);
    push({ id: nextId("sms-again"), state: "needs-review", summary: "SMS reminder · 80 contacts. Review requested again; nothing is sent until a person approves it", actor: REVIEWER.name, time: t });
  };

  const toolInput = {
    tool: "email.send_bulk",
    segment: "Spring renewal 2026",
    recipients: RECIPIENTS,
    excluded_opted_out: OPTED_OUT,
    subject: applied.subject,
    send_at: `2026-12-03T${applied.sendTime}:00`,
  };

  const banner =
    phase === "approved"
      ? ({ state: "ready", summary: `Email scheduled for ${applied.sendTime} today. You can cancel until it sends. The SMS reminder expired and wasn't sent.` } as const)
      : phase === "rejected"
        ? ({ state: "cancelled", summary: "Email rejected. Nothing was sent. The SMS reminder expired and wasn't sent." } as const)
        : ({ state: "waiting", summary: `1 send needs your review before ${PROPOSED.sendTime}. 1 earlier proposal expired and wasn't sent.` } as const);

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 px-cs-8 py-cs-8">
      <header className="flex flex-col gap-cs-1">
        <p className="text-overline uppercase text-text-tertiary">CRM agent · marketing operations</p>
        <h1 className="text-heading-1 text-text-primary">
          {phase === "approved" ? "Spring renewal email is scheduled" : phase === "rejected" ? "Spring renewal email was rejected" : "One email needs your decision"}
        </h1>
      </header>

      <RunStatusBanner
        {...banner}
        action={phase === "needs-review" ? { label: "Go to review", variant: "secondary", onClick: () => document.getElementById("email-review")?.focus() } : undefined}
      />

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-6">
          <Card title="What will be sent" titleAs="h2" region className="gap-cs-3">
            <dl className="grid grid-cols-[120px_minmax(0,1fr)] gap-y-cs-2 text-body-s">
              <dt className="text-text-tertiary">Message</dt>
              <dd className="text-text-primary">Bulk email · CRM agent proposal</dd>
              <dt className="text-text-tertiary">Segment</dt>
              <dd className="text-text-primary">Spring renewal 2026 <span className="font-mono text-data-s text-text-secondary">· {num(SEGMENT_SIZE)} contacts</span></dd>
              <dt className="text-text-tertiary">Recipients</dt>
              <dd className="font-mono text-data-s text-text-primary">{num(RECIPIENTS)} <span className="text-text-secondary">= {num(SEGMENT_SIZE)} in segment − {OPTED_OUT} opted out</span></dd>
              <dt className="text-text-tertiary">Subject</dt>
              <dd className="text-text-primary">{applied.subject}</dd>
              <dt className="text-text-tertiary">Sends</dt>
              <dd className="font-mono text-data-s text-text-primary">Today, {applied.sendTime}</dd>
            </dl>
            <h3 className="pt-cs-2 text-label-m text-text-secondary">Message preview</h3>
            <EmailPreview subject={applied.subject} />
          </Card>

          <Card title="Why this needs review" titleAs="h2" region className="gap-cs-3">
            <p className="text-body-m text-text-secondary">
              Needs review · send policy. {num(RECIPIENTS)} recipients against a {LIMIT}-recipient limit, over by {num(RECIPIENTS - LIMIT)}. The policy requires a person&rsquo;s approval for any send over {LIMIT} recipients.
            </p>
            <div className="grid grid-cols-4 gap-cs-2">
              <Cell label="Rule" value="Person approves" sub="any send over the limit" />
              <Cell label="Limit" value={`${LIMIT} recipients`} sub="per send" />
              <Cell label="Actual" value={`${num(RECIPIENTS)} recipients`} sub={`${num(SEGMENT_SIZE)} − ${OPTED_OUT} opted out`} />
              <Cell label="Margin" value={`+${num(RECIPIENTS - LIMIT)}`} sub="over the limit" attention />
            </div>
            <h3 className="pt-cs-2 text-label-m text-text-secondary">Agent checks · 4 of 4 passed</h3>
            <ul className="flex flex-col">
              {[
                ["Recipients selected", `${num(RECIPIENTS)} contacts`],
                ["Opt-outs excluded", `${OPTED_OUT} contacts removed from the segment`],
                ["Unsubscribe link", "present in the message footer"],
                ["Sender domain", "mail.harborpine.example"],
              ].map(([name, detail]) => (
                <li key={name} className="flex items-center gap-cs-3 border-b border-border-subtle py-cs-1-5 text-body-s last:border-b-0">
                  <span className="w-48 text-text-primary">{name}</span>
                  <span className="min-w-0 flex-1 font-mono text-data-s text-text-secondary">{detail}</span>
                  <span className="flex items-center gap-cs-1 text-label-s text-text-secondary"><Check className="size-3.5" aria-hidden="true" />Passed</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <div className="flex w-full flex-col gap-cs-6 lg:w-panel-review lg:shrink-0">
          {phase === "editing" ? (
            <EditForm
              now={nowSeconds()}
              current={applied}
              onSave={saveEdit}
              onBack={() => { backFromEdit.current = true; setPhase("needs-review"); }}
            />
          ) : (
            <ReviewPanel
              id="email-review"
              tabIndex={-1}
              className="outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-focus-ring"
              titleAs="h2"
              state={phase}
              actor="CRM agent"
              time="14:17"
              title={`Send “${applied.subject}” to ${num(RECIPIENTS)} contacts at ${applied.sendTime}`}
              explanation={
                phase === "rejected"
                  ? `Rejected by ${REVIEWER.name}. Nothing was sent.`
                  : `Needs review · send policy. ${num(RECIPIENTS)} recipients against a ${LIMIT} limit, over by ${num(RECIPIENTS - LIMIT)}.`
              }
              details={[
                { key: "Recipients", value: `${num(RECIPIENTS)} · Spring renewal 2026` },
                { key: "Sends", value: `Today, ${applied.sendTime}` },
              ]}
              toolCall={{ name: "email.send_bulk", input: toolInput }}
              consequence={
                phase === "approved"
                  ? `Scheduled for ${applied.sendTime} today. You can cancel until then. Once sent, emails can't be recalled.`
                  : phase === "rejected"
                    ? "Nothing was sent. The CRM agent was told why."
                    : `Approve schedules ${num(RECIPIENTS)} emails for ${applied.sendTime} today. Sent emails can't be recalled.`
              }
              signedBy={REVIEWER}
              signedAt={signedAt}
              edited={edited}
              diff={
                edited ? (
                  <DiffView
                    surface="flat"
                    editedBy={REVIEWER.name}
                    editedAt={signedAt}
                    fields={[
                      { field: "Subject", before: PROPOSED.subject, after: applied.subject },
                      { field: "Send time", before: PROPOSED.sendTime, after: applied.sendTime },
                      { field: "Recipients", before: num(RECIPIENTS), after: num(RECIPIENTS) },
                    ]}
                    showBadge={false}
                  />
                ) : undefined
              }
              rejectedBy={REVIEWER.name}
              rejectedAt={rejectedAt}
              rejectReason={rejectReason}
              drawSignature={Boolean(signatureId)}
              onApprove={approve}
              onEdit={() => setPhase("editing")}
              onReject={reject}
              onCancel={cancelApproval}
            />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <DecisionTimeline
            titleAs="h2"
            title="Recent agent actions"
            entries={trail}
            count={`${trail.length} entries`}
            drawSignatureFor={signatureId}
          />
        </div>
        <div className="flex w-full flex-col gap-cs-3 lg:w-panel-review lg:shrink-0">
          {smsRequestedAt ? (
            <Card title="SMS reminder · 80 contacts" titleAs="h2" region className="gap-cs-3 p-cs-5">
              <div className="flex flex-wrap items-center gap-cs-2">
                <DecisionBadge state="needs-review" />
                <span className="font-mono text-data-xs text-text-secondary">{REVIEWER.name} · {smsRequestedAt}</span>
              </div>
              <p className="text-body-m text-text-secondary">Review requested again. It expired at 13:42 and nothing has been sent. It stays unsent until a person approves it.</p>
            </Card>
          ) : (
            <ReviewPanel
              titleAs="h2"
              state="expired"
              actor="CRM agent"
              time="13:12"
              expiredAt="expired 13:42"
              title="SMS reminder to 80 contacts"
              explanation="Needs review. No one reviewed it within 30 min, so it expired at 13:42."
              details={[
                { key: "Recipients", value: "80 contacts" },
                { key: "Outcome", value: "Not sent" },
              ]}
              consequence="Nothing ran: the 80 contacts did not get the SMS. You can request review again, which puts it back in the queue for a person to approve, or leave it unsent."
              onRequestReview={requestSmsReview}
            />
          )}
        </div>
      </div>
    </main>
  );
}
