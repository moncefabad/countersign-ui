"use client";

import * as React from "react";
import { person } from "@/lib/decision";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { RuleCell, RuleCheckRow } from "@/components/ui/explanation-card";

const REVIEWER = person("Priya Nair");
const ORIGINAL = { subject: "Your spring renewal offer", sendAt: "15:00" };
const NOW = "14:12";
const RECIPIENTS = 1200;
const OPTED_OUT = 37;
const LIMIT = 500;

type Decision = "needs-review" | "approved" | "rejected";

const INITIAL_TRAIL: TimelineEntry[] = [
  { id: "s1", state: "proposed", summary: "SMS reminder · 80 contacts", actor: "CRM agent", time: "13:12:07" },
  { id: "s2", state: "needs-review", summary: "SMS reminder · 80 contacts · waiting for a person", actor: "CRM agent", time: "13:12:08" },
  { id: "s3", state: "expired", summary: "SMS reminder · 80 contacts · nobody reviewed it in 30 min. Nothing sent.", actor: "Review queue", time: "13:42:08" },
  { id: "e0", state: "executed", summary: "Excluded 37 opted-out contacts · 1,237 in segment, 1,200 selected", actor: "CRM agent", time: "14:05:09" },
  { id: "e1", state: "proposed", summary: "Email “Your spring renewal offer” · 1,200 recipients · 15:00", actor: "CRM agent", time: "14:05:10" },
  { id: "e2", state: "needs-review", summary: "Send policy · 1,200 recipients against a 500 limit, over by 700", actor: "Send policy", time: "14:05:12" },
];

function focusDecision() {
  document.querySelector<HTMLElement>("#send-review button:not([disabled])")?.focus();
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_minmax(0,1fr)] items-baseline gap-cs-3 border-b border-border-subtle py-cs-2">
      <dt className="text-body-s text-text-tertiary">{k}</dt>
      <dd className="min-w-0 text-body-m text-text-primary">{children}</dd>
    </div>
  );
}

function validateTime(v: string): string | undefined {
  const m = /^(\d{1,2}):(\d{2})$/.exec(v.trim());
  if (!m) return "Use 24-hour time, like 15:30.";
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return "That isn't a valid time today.";
  if (h * 60 + min <= 14 * 60 + 12) return `Choose a time after now (${NOW}).`;
  return undefined;
}

export function SendReview() {
  const [decision, setDecision] = React.useState<Decision>("needs-review");
  const [proposal, setProposal] = React.useState(ORIGINAL);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(ORIGINAL);
  const [timeError, setTimeError] = React.useState<string>();
  const [subjectError, setSubjectError] = React.useState<string>();
  const [sms, setSms] = React.useState<"expired" | "requested">("expired");
  const [trail, setTrail] = React.useState<TimelineEntry[]>(INITIAL_TRAIL);
  const [signedAt, setSignedAt] = React.useState("");
  const [rejectInfo, setRejectInfo] = React.useState({ at: "", reason: "" });
  const [signFor, setSignFor] = React.useState<string>();
  const clock = React.useRef(0);
  const subjectRef = React.useRef<HTMLInputElement>(null);
  const smsRef = React.useRef<HTMLHeadingElement>(null);

  const stamp = () => {
    clock.current += 17;
    const total = 14 * 3600 + 12 * 60 + 30 + clock.current;
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    return [h, m, sec].map((n) => String(n).padStart(2, "0")).join(":");
  };
  const add = (e: TimelineEntry) => setTrail((t) => [...t, e]);

  const edited = proposal.subject !== ORIGINAL.subject || proposal.sendAt !== ORIGINAL.sendAt;
  const over = RECIPIENTS - LIMIT;

  const startEdit = () => {
    setDraft(proposal);
    setTimeError(undefined);
    setSubjectError(undefined);
    setEditing(true);
    setTimeout(() => subjectRef.current?.focus(), 0);
  };
  const applyEdit = () => {
    const te = validateTime(draft.sendAt);
    const se = draft.subject.trim() ? undefined : "The subject can't be empty.";
    setTimeError(te);
    setSubjectError(se);
    if (te || se) return;
    setProposal({ subject: draft.subject.trim(), sendAt: draft.sendAt.trim().padStart(5, "0") });
    setEditing(false);
    setTimeout(focusDecision, 0);
  };
  const discardEdit = () => {
    setEditing(false);
    setTimeout(focusDecision, 0);
  };
  const revertEdits = () => {
    setProposal(ORIGINAL);
    setTimeout(focusDecision, 0);
  };

  const approve = () => {
    const t = stamp();
    setSignedAt(t);
    setDecision("approved");
    setEditing(false);
    setSignFor("sign");
    add({
      id: "sign",
      kind: "countersigned",
      state: edited ? "edited" : "approved",
      signedBy: REVIEWER,
      time: t,
      summary: `Send scheduled for ${proposal.sendAt} · 1,200 recipients${edited ? " · edited before running" : ""}`,
    });
  };
  const cancelApproval = () => {
    setDecision("needs-review");
    setSignFor(undefined);
    add({ id: `cancel-${trail.length}`, state: "needs-review", summary: "Approval cancelled before the send ran · back in review. Nothing sent.", actor: REVIEWER.name, time: stamp() });
  };
  const reject = (reason: string) => {
    const t = stamp();
    setRejectInfo({ at: t, reason });
    setDecision("rejected");
    setEditing(false);
    add({ id: "rej", state: "rejected", summary: `Spring renewal email · 1,200 recipients${reason ? ` · ${reason}` : ""}. Nothing sent.`, actor: REVIEWER.name, time: t });
  };
  const requestSmsReview = () => {
    setSms("requested");
    add({ id: "sms-req", state: "needs-review", summary: "SMS reminder · 80 contacts · review requested again. Nothing sent.", actor: REVIEWER.name, time: stamp() });
    setTimeout(() => smsRef.current?.focus(), 0);
  };

  const diff = (
    <DiffView
      surface="flat"
      showBadge={false}
      fields={[
        { field: "Subject", before: ORIGINAL.subject, after: proposal.subject },
        { field: "Send time", before: `Today ${ORIGINAL.sendAt}`, after: `Today ${proposal.sendAt}` },
      ]}
      editedBy={REVIEWER.name}
      editedAt={signedAt || NOW}
      note="The original proposal is kept in the audit trail. Approve sends the edited version."
    />
  );

  const bannerSummary =
    decision === "needs-review"
      ? "1 send needs your decision before anything goes out. 1 earlier SMS reminder expired and wasn't sent."
      : decision === "approved"
        ? `Approved by ${REVIEWER.name}. 1,200 emails send at ${proposal.sendAt} today. You can cancel until then.`
        : "Rejected. Nothing was sent. 1 earlier SMS reminder expired and wasn't sent.";

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 px-cs-8 py-cs-8">
      <header className="flex flex-col gap-cs-1">
        <p className="text-overline uppercase text-text-tertiary">CRM agent · send review</p>
        <h1 className="text-heading-2 text-text-primary">Review the proposed email send</h1>
      </header>

      <RunStatusBanner
        state={decision === "needs-review" ? "waiting" : decision === "approved" ? "ready" : "cancelled"}
        summary={bannerSummary}
        action={decision === "needs-review" ? { label: "Go to decision", variant: "secondary", onClick: focusDecision } : undefined}
      />

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-6">
          <Card region title="What will be sent" titleAs="h2" className="gap-cs-3">
            <dl className="flex flex-col">
              <Row k="Subject">{proposal.subject}</Row>
              <Row k="Segment">Spring renewal 2026</Row>
              <Row k="Recipients">
                <span className="font-mono text-data-m">1,200</span> contacts
                <span className="block font-mono text-data-xs text-text-tertiary">1,237 in segment − 37 opted out = 1,200 selected</span>
              </Row>
              <Row k="Sends">
                Today at <span className="font-mono text-data-m">{proposal.sendAt}</span>
                {proposal.sendAt !== ORIGINAL.sendAt ? <span className="ml-cs-2 font-mono text-data-xs text-text-tertiary">was {ORIGINAL.sendAt}</span> : null}
              </Row>
            </dl>

            <figure className="flex flex-col gap-cs-2" aria-label="Message preview">
              <figcaption className="text-label-s text-text-secondary">Message preview</figcaption>
              <div className="flex flex-col gap-cs-3 rounded-sm bg-surface-inset p-cs-4 inset-ring inset-ring-border-subtle">
                <p className="text-label-m text-text-tertiary">
                  Subject: <span className="text-text-primary">{proposal.subject}</span>
                </p>
                <div className="flex max-w-content-prose flex-col gap-cs-3 text-body-m text-text-primary">
                  <p>Hi {"{first name}"},</p>
                  <p>Your plan renews this spring, and we’d like to make staying easy. Renew early and keep your current rate for another year.</p>
                  <p>
                    <span className="inline-block rounded-pill bg-surface-overlay px-cs-3 py-cs-1 text-label-m inset-ring inset-ring-border-strong">Renew my plan</span>
                  </p>
                  <p className="text-body-s text-text-tertiary">
                    You’re getting this because you’re a Northwind customer. <span className="underline">Unsubscribe</span>
                  </p>
                </div>
              </div>
            </figure>

            {edited && !editing ? (
              <div className="flex flex-col gap-cs-2">
                {diff}
                <div>
                  <Button variant="ghost" size="sm" label="Discard changes" onClick={revertEdits} />
                </div>
              </div>
            ) : null}

            {editing ? (
              <form
                aria-label="Change this send"
                className="flex flex-col gap-cs-3 rounded-sm bg-surface-inset p-cs-4 inset-ring inset-ring-border-default"
                onSubmit={(e) => {
                  e.preventDefault();
                  applyEdit();
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") discardEdit();
                }}
              >
                <h3 className="text-heading-4 text-text-primary">Change this send</h3>
                <p className="text-caption text-text-tertiary">Recipients stay as the agent selected them. Nothing is sent until you approve.</p>
                <div className="grid gap-cs-3 md:grid-cols-[minmax(0,1fr)_160px]">
                  <Input ref={subjectRef} label="Subject" mono={false} value={draft.subject} error={subjectError} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
                  <Input label="Send time" value={draft.sendAt} error={timeError} hint={`24-hour, after ${NOW}`} suffix="today" onChange={(e) => setDraft({ ...draft, sendAt: e.target.value })} />
                </div>
                <div className="flex flex-wrap gap-cs-2">
                  <Button type="submit" variant="secondary" label="Apply changes" />
                  <Button type="button" variant="ghost" label="Discard changes" onClick={discardEdit} />
                </div>
              </form>
            ) : null}
          </Card>

          <Card region title="Why this needs review" titleAs="h2" className="gap-cs-3">
            <p className="text-body-m text-text-secondary">
              The send policy requires a person’s approval for any send over {LIMIT} recipients. This send has{" "}
              <span className="font-mono text-data-m text-text-primary">1,200</span>, over by <span className="font-mono text-data-m text-text-primary">+{over}</span>.
            </p>
            <dl className="grid grid-cols-2 overflow-hidden rounded-sm inset-ring inset-ring-border-subtle md:grid-cols-4">
              <RuleCell label="Rule" value="Send policy" sub="approval over 500" mono={false} />
              <RuleCell label="Limit" value="500" sub="recipients" />
              <RuleCell label="Actual" value="1,200" sub="recipients" />
              <RuleCell label="Margin" value="+700" sub="2.4× the limit" />
            </dl>
            <div className="flex flex-col">
              <h3 className="text-label-m text-text-secondary">Agent checks · 2 of 2 passed</h3>
              <ul>
                <RuleCheckRow name="Unsubscribe link" detail="present in the message" result="passed" />
                <RuleCheckRow name="Sender domain" detail="check passed" result="passed" />
              </ul>
            </div>
          </Card>
        </div>

        <div className="w-full shrink-0 lg:w-panel-review">
          <ReviewPanel
            id="send-review"
            titleAs="h2"
            state={decision}
            actor="CRM agent"
            time="14:05:12"
            title={`Send “${proposal.subject}” to 1,200 contacts`}
            explanation="Needs review · send policy. 1,200 recipients against a 500-recipient limit, over by 700."
            details={[
              { key: "Recipients", value: "1,200 contacts" },
              { key: "Segment", value: "Spring renewal 2026" },
              { key: "Sends", value: `Today ${proposal.sendAt}` },
            ]}
            toolCall={{
              name: "email.send_bulk",
              input: { segment: "Spring renewal 2026", recipients: RECIPIENTS, excluded_opted_out: OPTED_OUT, subject: proposal.subject, send_at: `today ${proposal.sendAt}` },
            }}
            consequence={
              decision === "approved"
                ? `Scheduled for ${proposal.sendAt} today. You can cancel until it sends. Sent emails can’t be recalled.`
                : `Approve schedules 1,200 emails for ${proposal.sendAt} today. Sent emails can’t be recalled. Nothing is sent without approval.`
            }
            signedBy={REVIEWER}
            signedAt={signedAt}
            edited={edited}
            diff={edited ? diff : undefined}
            rejectedBy={REVIEWER.name}
            rejectedAt={rejectInfo.at}
            rejectReason={rejectInfo.reason || undefined}
            drawSignature={signFor === "sign"}
            onApprove={approve}
            onEdit={startEdit}
            onReject={reject}
            onCancel={cancelApproval}
          />
        </div>
      </div>

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <DecisionTimeline titleAs="h2" title="Agent log · recent actions" entries={trail} count={`${trail.length} of ${trail.length}`} drawSignatureFor={signFor} />
        </div>
        <div className="w-full shrink-0 lg:w-panel-review">
          {sms === "expired" ? (
            <ReviewPanel
              titleAs="h2"
              state="expired"
              actor="CRM agent"
              time="13:12:08"
              expiredAt="expired 13:42:08"
              title="SMS reminder to 80 contacts"
              explanation="Needed review. Nobody reviewed it within 30 minutes, so it expired. It wasn’t approved or rejected."
              details={[
                { key: "Recipients", value: "80 contacts" },
                { key: "Channel", value: "SMS" },
                { key: "Outcome", value: "Not sent" },
              ]}
              consequence="Nothing was sent: none of the 80 contacts received it. Request review to put it back in front of a reviewer. It sends only if someone approves it."
              onRequestReview={requestSmsReview}
            />
          ) : (
            <section aria-labelledby="sms-title" className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 inset-ring inset-ring-border-subtle">
              <div className="flex flex-wrap items-center gap-cs-2">
                <DecisionBadge state="needs-review" />
                <span className="font-mono text-data-xs text-text-secondary">{REVIEWER.name} · review requested</span>
              </div>
              <h2 id="sms-title" ref={smsRef} tabIndex={-1} className="text-heading-3 text-text-primary outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-focus-ring">
                SMS reminder to 80 contacts
              </h2>
              <p className="text-body-m text-text-secondary">Review requested again. The reminder will come back here for approval. Nothing has been sent, and it won’t send until someone approves it.</p>
            </section>
          )}
        </div>
      </div>
    </main>
  );
}
