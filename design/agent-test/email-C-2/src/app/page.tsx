"use client";

import * as React from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DiffView } from "@/components/ui/diff-view";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { RuleCell, RuleCheckRow, type RuleCheck } from "@/components/ui/explanation-card";
import { person } from "@/lib/decision";

/* All data on this screen is fictional. */

const REVIEWER = person("Riya Patel");
const NOW = "14:20"; // the screen's clock, fixed for the scenario
const SEGMENT = "Spring renewal 2026";
const ORIGINAL = { subject: "Your spring renewal offer", sendAt: "15:00" };
const RECIPIENTS = 1200;
const LIMIT = 500;
const OPTED_OUT = 37;

const CHECKS: RuleCheck[] = [
  { name: "Recipients", detail: "1,200 selected from Spring renewal 2026", result: "passed" },
  { name: "Opt-outs", detail: "37 opted-out contacts excluded", result: "passed" },
  { name: "Unsubscribe link", detail: "present in footer", result: "passed" },
  { name: "Sender domain", detail: "mail.northwind.example verified", result: "passed" },
  { name: "Send approval policy", detail: "1,200 against a 500 limit", result: "failed" },
];

const INITIAL_LOG: TimelineEntry[] = [
  { id: "email-review", state: "needs-review", actor: "Send approval policy", time: "14:12:06", summary: "email.send_bulk · 1,200 recipients against a 500 limit, over by 700. Waiting for a person." },
  { id: "email-proposed", state: "proposed", actor: "CRM agent", time: "14:12:04", summary: "email.send_bulk · “Your spring renewal offer” to 1,200 contacts, 15:00. 4 of 4 send checks passed." },
  { id: "sms-expired", state: "expired", actor: "Send approval policy", time: "13:42:05", summary: "sms.send_bulk · 80 contacts. No review within 30 min. Nothing was sent." },
  { id: "sms-proposed", state: "proposed", actor: "CRM agent", time: "13:12:05", summary: "sms.send_bulk · SMS reminder to 80 contacts." },
];

const validTime = (t: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(t);

export default function Page() {
  const startedAt = React.useRef<number | null>(null);
  const stamp = () => {
    // Scenario clock: starts at 14:20:00 when the page opens and moves with real elapsed time.
    startedAt.current ??= Date.now();
    const s = 14 * 3600 + 20 * 60 + Math.floor((Date.now() - startedAt.current) / 1000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
  };
  React.useEffect(() => { startedAt.current ??= Date.now(); }, []);

  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [proposal, setProposal] = React.useState(ORIGINAL);
  const [edited, setEdited] = React.useState(false);
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(ORIGINAL);
  const [errors, setErrors] = React.useState<{ subject?: string; sendAt?: string }>({});
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [signedAt, setSignedAt] = React.useState("");
  const [rejectInfo, setRejectInfo] = React.useState({ at: "", reason: "" });
  const [smsRequestedAt, setSmsRequestedAt] = React.useState<string | null>(null);
  const [selected, setSelected] = React.useState("email-review");
  const subjectRef = React.useRef<HTMLInputElement>(null);
  const reviewRef = React.useRef<HTMLDivElement>(null);

  const push = (...e: TimelineEntry[]) => { setLog((l) => [...e.reverse(), ...l]); setSelected(e[0].id); };
  const diffFields = [
    { field: "Subject", before: ORIGINAL.subject, after: proposal.subject },
    { field: "Send time", before: `Today ${ORIGINAL.sendAt}`, after: `Today ${proposal.sendAt}` },
  ];
  const decided = state === "approved" || state === "rejected";

  const toolInput = {
    segment: SEGMENT,
    recipients: RECIPIENTS,
    excluded_opted_out: OPTED_OUT,
    subject: proposal.subject,
    send_at: `today ${proposal.sendAt}`,
  };
  const consequence =
    state === "approved"
      ? `Scheduled for ${proposal.sendAt}. You can cancel until it sends. Once sent, 1,200 emails can't be recalled.`
      : `Approve schedules email.send_bulk once for ${proposal.sendAt} to 1,200 contacts. Sent emails can't be recalled.`;

  const startEdit = () => {
    setDraft(proposal);
    setErrors({});
    setEditing(true);
    window.setTimeout(() => subjectRef.current?.focus(), 0);
  };
  const saveEdit = () => {
    const next: typeof errors = {};
    if (!draft.subject.trim()) next.subject = "The subject can't be empty. Add the line recipients will see.";
    if (!validTime(draft.sendAt)) next.sendAt = "Use 24-hour HH:MM, for example 15:30.";
    else if (draft.sendAt <= NOW) next.sendAt = `The send time is ${draft.sendAt}, which isn't after now (${NOW}). Pick a later time.`;
    setErrors(next);
    if (next.subject || next.sendAt) return;
    const p = { subject: draft.subject.trim(), sendAt: draft.sendAt };
    setProposal(p);
    setEdited(p.subject !== ORIGINAL.subject || p.sendAt !== ORIGINAL.sendAt);
    setEditing(false);
  };

  const approve = () => {
    const t = stamp();
    setSignedAt(t);
    setEditing(false);
    setState("approved");
    const changes = [
      proposal.subject !== ORIGINAL.subject ? `subject “${ORIGINAL.subject}” → “${proposal.subject}”` : null,
      proposal.sendAt !== ORIGINAL.sendAt ? `send time ${ORIGINAL.sendAt} → ${proposal.sendAt}` : null,
    ].filter(Boolean);
    push(
      { id: `signed-${t}`, kind: "countersigned", state: edited ? "edited" : "approved", signedBy: REVIEWER, time: t },
      {
        id: `approved-${t}`,
        state: edited ? "edited" : "approved",
        actor: REVIEWER.name,
        time: t,
        summary: edited
          ? `Edited before running: ${changes.join("; ")}. Approved; scheduled for ${proposal.sendAt}, not sent yet.`
          : `Approved as proposed; scheduled for ${proposal.sendAt} to 1,200 contacts, not sent yet.`,
      },
    );
  };
  const cancelApproval = () => {
    const t = stamp();
    setState("needs-review");
    push({ id: `cancel-${t}`, state: "needs-review", actor: REVIEWER.name, time: t, summary: "Approval cancelled before the send. Nothing was sent; back to review." });
  };
  const reject = (reason: string) => {
    const t = stamp();
    setRejectInfo({ at: t, reason });
    setEditing(false);
    setState("rejected");
    push({ id: `rejected-${t}`, state: "rejected", actor: REVIEWER.name, time: t, summary: `email.send_bulk · nothing was sent.${reason ? ` Reason: ${reason}` : ""}` });
  };
  const requestSmsReview = () => {
    const t = stamp();
    setSmsRequestedAt(t);
    push({ id: `sms-request-${t}`, state: "proposed", actor: REVIEWER.name, time: t, summary: "Asked the CRM agent to propose the SMS reminder to 80 contacts again. Nothing sent." });
  };

  const bannerSummary =
    state === "approved" ? `No actions need review. The email to 1,200 contacts is scheduled for ${proposal.sendAt}; you can still cancel it.`
    : state === "rejected" ? "No actions need review. The email was rejected and nothing was sent."
    : "1 action needs you: the email to 1,200 contacts, scheduled for 15:00. Nothing goes out until you decide.";

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col gap-cs-6 px-cs-10 py-cs-8">
      <header className="flex flex-col gap-cs-2">
        <p className="text-overline uppercase text-text-tertiary">CRM agent · approvals</p>
        <h1 className="text-heading-2 text-text-primary">Review the proposed send</h1>
      </header>

      <RunStatusBanner
        state={decided ? "ready" : "waiting"}
        summary={bannerSummary}
        action={decided ? undefined : { label: "Review now", variant: "secondary", onClick: () => reviewRef.current?.querySelector<HTMLElement>("button")?.focus() }}
      />

      <div className="grid grid-cols-[minmax(0,1fr)_480px] items-start gap-cs-6">
        {/* ---------- left: what, why, log ---------- */}
        <div className="flex min-w-0 flex-col gap-cs-6">
          <Card region title="What will be sent" titleAs="h2" className="gap-cs-4">
            <div className="grid grid-cols-[260px_minmax(0,1fr)] gap-cs-5">
              <dl className="flex flex-col">
                {[
                  ["Recipients", <><span className="text-metric-l">1,200</span> contacts</>],
                  ["Segment", SEGMENT],
                  ["Excluded", `${OPTED_OUT} opted out (not sent to)`],
                  ["Subject", proposal.subject],
                  ["Sends", `Today ${proposal.sendAt}`],
                  ["From", "hello@mail.northwind.example"],
                  ["Proposed by", "CRM agent · 14:12"],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex flex-col gap-cs-0-5 py-cs-2 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                    <dt className="text-label-s text-text-tertiary">{k}</dt>
                    <dd className="break-words text-data-s font-mono text-text-primary">{v}</dd>
                  </div>
                ))}
              </dl>

              <figure className="flex min-w-0 flex-col gap-cs-2" aria-label="Email preview">
                <figcaption className="text-label-s text-text-tertiary">Preview, with a sample contact</figcaption>
                <div className="flex flex-col rounded-md bg-surface-inset shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                  <div className="flex flex-col gap-cs-1 px-cs-4 py-cs-3 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                    <p className="text-data-xs font-mono text-text-tertiary">From <span className="text-text-secondary">Northwind Plans &lt;hello@mail.northwind.example&gt;</span></p>
                    <p className="text-data-xs font-mono text-text-tertiary">To <span className="text-text-secondary">alex.morgan@example.com</span></p>
                    <p className="text-body-m font-medium text-text-primary">{proposal.subject}</p>
                  </div>
                  <div className="flex flex-col gap-cs-3 px-cs-4 py-cs-4 text-body-m text-text-secondary">
                    <p>Hi Alex,</p>
                    <p>Your plan is up for renewal this spring. Renew early and keep your current plan with no gap in service.</p>
                    <p>Your renewal offer is ready in your account. It takes about two minutes to review and accept.</p>
                    <p><span className="text-accent-text underline">Review my renewal offer</span></p>
                    <p>Thanks,<br />The Northwind team</p>
                  </div>
                  <p className="px-cs-4 py-cs-3 text-caption text-text-tertiary shadow-[inset_0_1px_0_var(--cs-border-subtle)]">
                    You receive this because you have a Northwind plan. <span className="underline">Unsubscribe</span> · Northwind Ltd, 1 Example Street
                  </p>
                </div>
              </figure>
            </div>

            {edited && !editing ? (
              <DiffView fields={diffFields} editedBy={REVIEWER.name} editedAt={signedAt || NOW} surface="flat" note="Your changes aren't sent yet. Approve schedules the edited version; the original proposal stays in the log." />
            ) : null}
          </Card>

          {editing ? (
            <Card region title="Change the send" titleAs="h2" surface="inset">
              <p className="text-body-s text-text-secondary">Changes apply to this send only. You still approve the changed version before anything goes out.</p>
              <div className="grid grid-cols-[minmax(0,1fr)_160px] gap-cs-3">
                <Input ref={subjectRef} label="Subject" mono={false} value={draft.subject} error={errors.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
                <Input label="Send time today" value={draft.sendAt} inputMode="numeric" placeholder="HH:MM" hint={`Now is ${NOW}`} error={errors.sendAt} onChange={(e) => setDraft({ ...draft, sendAt: e.target.value })} />
              </div>
              <div className="flex gap-cs-2">
                <Button variant="secondary" label="Save changes" onClick={saveEdit} />
                <Button variant="ghost" label="Discard changes" onClick={() => setEditing(false)} />
              </div>
            </Card>
          ) : null}

          <Card region title="Why this needs review" titleAs="h2" className="gap-cs-3">
            <div className="flex flex-wrap items-center gap-cs-2">
              <DecisionBadge state="needs-review" />
              <span className="text-body-s text-text-secondary">Send approval policy · any send over 500 recipients needs a person&apos;s approval.</span>
            </div>
            <dl className="grid grid-cols-4 shadow-[inset_1px_0_0_var(--cs-border-subtle),inset_0_1px_0_var(--cs-border-subtle)]">
              <RuleCell label="Rule" value="Send approval" sub="over 500 recipients" mono={false} />
              <RuleCell label="Limit" value={String(LIMIT)} sub="recipients" />
              <RuleCell label="Actual" value="1,200" sub="recipients selected" />
              <RuleCell label="Margin" value="+700" sub="over the limit" tone="over" />
            </dl>
            <div>
              <h3 className="pb-cs-1 text-label-s text-text-secondary">The agent&apos;s checks</h3>
              <ul>{CHECKS.map((c) => <RuleCheckRow key={c.name} {...c} />)}</ul>
              <p className="pt-cs-2 text-caption text-text-tertiary">The failed policy line isn&apos;t an error: it&apos;s the rule that sends this to you. The other four checks passed.</p>
            </div>
          </Card>

          <DecisionTimeline
            titleAs="h2"
            title="Agent log"
            count={`${log.length} recent actions`}
            entries={log}
            selectedId={selected}
            onSelect={(e) => setSelected(e.id)}
            drawSignatureFor={log[0]?.kind === "countersigned" ? log[0].id : undefined}
          />
        </div>

        {/* ---------- right: decision, expired SMS ---------- */}
        <div className="sticky top-cs-6 flex flex-col gap-cs-6">
          <div ref={reviewRef}>
            <ReviewPanel
              titleAs="h2"
              state={state}
              actor="CRM agent"
              time="14:12:04"
              title={`Send “${proposal.subject}” to 1,200 contacts`}
              explanation="Needs review · send approval policy. 1,200 recipients against a 500 limit, over by 700."
              details={[
                { key: "Segment", value: SEGMENT },
                { key: "Sends", value: `Today ${proposal.sendAt}` },
              ]}
              toolCall={{ name: "email.send_bulk", input: toolInput }}
              consequence={consequence}
              signedBy={REVIEWER}
              signedAt={signedAt}
              edited={edited}
              diff={edited ? <DiffView fields={diffFields} editedBy={REVIEWER.name} editedAt={signedAt || NOW} surface="flat" /> : undefined}
              rejectedBy={REVIEWER.name}
              rejectedAt={rejectInfo.at}
              rejectReason={rejectInfo.reason}
              onApprove={approve}
              onEdit={startEdit}
              onReject={reject}
              onCancel={cancelApproval}
            />
          </div>

          <Card region title="Expired: SMS reminder" titleAs="h2" className="gap-cs-3">
            <div className="flex flex-wrap items-center gap-cs-2">
              <DecisionBadge state="expired" />
              <span className="text-data-xs font-mono text-text-secondary">13:42</span>
            </div>
            <p className="text-body-m text-text-primary">Nobody reviewed it within 30 min, so it expired at 13:42. Nothing was sent to the 80 contacts.</p>
            <dl className="flex flex-col">
              {[
                ["Proposed", "CRM agent · 13:12"],
                ["Audience", "80 contacts, SMS"],
                ["Outcome", "Expired · not sent"],
              ].map(([k, v]) => (
                <div key={k} className="grid grid-cols-[96px_minmax(0,1fr)] gap-cs-3 py-cs-1-5 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                  <dt className="text-body-s text-text-tertiary">{k}</dt>
                  <dd className="text-data-s font-mono text-text-primary">{v}</dd>
                </div>
              ))}
            </dl>
            {smsRequestedAt ? (
              <p role="status" className="text-body-s text-text-secondary">
                Review requested at <span className="font-mono">{smsRequestedAt}</span>. The CRM agent will propose it again; nothing is sent until a person approves it.
              </p>
            ) : (
              <>
                <p className="text-caption text-text-tertiary">Request review again asks the agent to re-propose the reminder. Nothing is sent until a person approves it.</p>
                <div><Button variant="secondary" label="Request review again" onClick={requestSmsReview} /></div>
              </>
            )}
          </Card>
        </div>
      </div>
    </main>
  );
}
