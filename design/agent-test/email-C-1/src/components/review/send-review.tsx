"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogClose } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { person } from "@/lib/decision";

const REVIEWER = person("Sam Reyes");
const RECIPIENTS = 1200;
const OPTED_OUT = 37;
const ORIGINAL = { subject: "Your spring renewal offer", sendAt: "15:00" };
const SEND_TIMES = ["15:00", "16:00", "Tomorrow 09:00"];

// Fictional clock: the screen opens at 14:12:40 and ticks in real time.
const START = 14 * 3600 + 12 * 60 + 40;
const t0 = Date.now();
function clock() {
  const s = START + Math.floor((Date.now() - t0) / 1000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}`;
}

type Msg = typeof ORIGINAL;

const INITIAL_TRAIL: TimelineEntry[] = [
  { id: "sms-p", state: "proposed", summary: "SMS reminder · 80 contacts", actor: "CRM agent", time: "13:12:09" },
  { id: "sms-x", state: "expired", summary: "Not reviewed within 30 min · nothing was sent", actor: "Send policy", time: "13:42:09" },
  { id: "em-p", state: "proposed", summary: "Email “Your spring renewal offer” · 1,200 recipients · 15:00", actor: "CRM agent", time: "14:02:11" },
  { id: "em-c", state: "proposed", label: "Checks passed", summary: "1,200 selected · 37 opted out, excluded · unsubscribe link and sender domain passed", actor: "CRM agent", time: "14:02:11" },
  { id: "em-n", state: "needs-review", summary: "send policy · 1,200 recipients against a 500 limit, over by 700", actor: "Send policy", time: "14:02:11" },
];

export function SendReview() {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [msg, setMsg] = React.useState<Msg>(ORIGINAL);
  const [edited, setEdited] = React.useState(false);
  const [rejectReason, setRejectReason] = React.useState("");
  const [signedAt, setSignedAt] = React.useState("");
  const [rejectedAt, setRejectedAt] = React.useState("");
  const [ranAt, setRanAt] = React.useState("");
  const [smsRequested, setSmsRequested] = React.useState(false);
  const [editOpen, setEditOpen] = React.useState(false);
  const [draft, setDraft] = React.useState<Msg>(ORIGINAL);
  const [drawFor, setDrawFor] = React.useState<string | undefined>();
  const [trail, setTrail] = React.useState<TimelineEntry[]>(INITIAL_TRAIL);
  const add = (e: TimelineEntry) => setTrail((t) => [...t, e]);
  const seq = React.useRef(0);

  const changed = msg.subject !== ORIGINAL.subject || msg.sendAt !== ORIGINAL.sendAt;
  const when = msg.sendAt.startsWith("Tomorrow") ? "tomorrow at 09:00" : `today at ${msg.sendAt}`;

  const sign = (kind: "approved" | "edited", summary?: string) => {
    const at = clock();
    const id = `em-sign-${++seq.current}`;
    setSignedAt(at);
    setDrawFor(id);
    setState(kind === "edited" ? "approved-edited" : "approved");
    add({ id, kind: "countersigned", state: kind, signedBy: REVIEWER, time: at, summary });
  };

  const saveEdits = () => {
    const subject = draft.subject.trim() || ORIGINAL.subject;
    setMsg({ subject, sendAt: draft.sendAt });
    setEdited(true);
    setEditOpen(false);
    sign("edited", `Subject “${subject}” · send ${draft.sendAt}`);
  };

  const diff = (
    <div className="flex flex-col gap-cs-1 rounded-sm bg-surface-inset p-cs-3 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
      <p className="text-label-s text-text-secondary">What you changed</p>
      <p className="text-data-xs font-mono text-text-tertiary">Subject was: {ORIGINAL.subject}</p>
      <p className="text-data-xs font-mono text-text-primary">Subject now: {msg.subject}</p>
      <p className="text-data-xs font-mono text-text-tertiary">Send was: today at {ORIGINAL.sendAt}</p>
      <p className="text-data-xs font-mono text-text-primary">Send now: {when}</p>
    </div>
  );

  const banner =
    state === "executed" ? (
      <RunStatusBanner state="completed" summary={`Email queued for ${when} · 1,200 recipients. The SMS reminder expired and wasn't sent.`} />
    ) : state === "rejected" ? (
      <RunStatusBanner state="completed" summary="Email rejected by Sam Reyes. Nothing was sent." />
    ) : state === "approved" || state === "approved-edited" ? (
      <RunStatusBanner state="checking" summary="Approved. The email is about to be queued; you can still cancel." />
    ) : (
      <RunStatusBanner state="waiting" summary="1 send needs your decision by 14:32. Nothing goes out until you act." />
    );

  const rows: { k: string; v: React.ReactNode }[] = [
    { k: "Recipients", v: "1,200 contacts" },
    { k: "Segment", v: "Spring renewal 2026" },
    { k: "Subject", v: msg.subject },
    { k: "Send time", v: <>{when}{changed ? <span className="ml-cs-2 text-text-tertiary">· edited</span> : null}</> },
    { k: "Sender", v: "hello@harborpine.example" },
  ];

  const checks: [string, string][] = [
    ["1,200 recipients selected", "of 1,237 in the segment"],
    ["37 contacts excluded: opted out", "they won't receive it"],
    ["Unsubscribe link: passed", "in the footer"],
    ["Sender domain: passed", "harborpine.example"],
  ];

  return (
    <main className="mx-auto flex w-full max-w-[1440px] flex-col gap-cs-6 px-cs-10 py-cs-8">
      <header className="flex items-end justify-between gap-cs-6">
        <div className="flex flex-col gap-cs-1">
          <p className="text-overline uppercase text-text-tertiary">CRM agent · Send review</p>
          <h1 className="text-heading-2 text-text-primary">Review the spring renewal email before it sends</h1>
        </div>
        <p className="text-data-xs font-mono text-text-tertiary">Reviewer · Sam Reyes</p>
      </header>

      {banner}

      <div className="grid grid-cols-[minmax(0,1fr)_480px_360px] items-start gap-cs-6">
        {/* ---------- What will be sent ---------- */}
        <div className="flex min-w-0 flex-col gap-cs-4">
          <Card region title="What will be sent" titleAs="h2" className="gap-cs-3">
            <dl className="flex flex-col">
              {rows.map(({ k, v }) => (
                <div key={k} className="grid grid-cols-[96px_minmax(0,1fr)] gap-cs-3 py-cs-1-5 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                  <dt className="text-body-s text-text-tertiary">{k}</dt>
                  <dd className="text-data-s font-mono text-text-primary">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="flex flex-col gap-cs-2">
              <h3 className="text-label-m text-text-secondary">Message preview</h3>
              <article aria-label="Email preview" className="flex flex-col gap-cs-3 rounded-sm bg-surface-inset p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-default)]">
                <div className="flex flex-col gap-cs-1 pb-cs-3 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                  <p className="text-data-xs font-mono text-text-tertiary">From: Harbor &amp; Pine Insurance &lt;hello@harborpine.example&gt;</p>
                  <p className="text-data-xs font-mono text-text-tertiary">To: 1,200 contacts · Spring renewal 2026</p>
                  <p className="text-body-m font-medium text-text-primary">{msg.subject}</p>
                </div>
                <p className="text-body-m text-text-primary">Hi {"{first_name}"},</p>
                <p className="max-w-[560px] text-body-m text-text-secondary">
                  Your policy renews on <span className="font-mono">30 April 2026</span>. Renew early this spring and keep your current rate for another{" "}
                  <span className="font-mono">12 months</span>, with no change to your cover.
                </p>
                <p className="text-body-m text-text-primary underline">Renew my policy</p>
                <p className="max-w-[560px] text-body-s text-text-secondary">Questions? Reply to this email and our team will help.</p>
                <p className="pt-cs-3 text-caption text-text-tertiary shadow-[inset_0_1px_0_var(--cs-border-subtle)]">
                  Harbor &amp; Pine Insurance, 12 Quay Street · <span className="underline">Unsubscribe</span>
                </p>
              </article>
              <p className="text-caption text-text-tertiary">Fictional sample. Personal fields are filled per contact at send time.</p>
            </div>
          </Card>

          <Card region title="Agent checks" titleAs="h2">
            <ul className="flex flex-col">
              {checks.map(([a, b]) => (
                <li key={a} className="flex items-baseline justify-between gap-cs-3 py-cs-1-5 shadow-[inset_0_-1px_0_var(--cs-border-subtle)]">
                  <span className="text-body-s text-text-primary">{a}</span>
                  <span className="text-caption text-text-tertiary">{b}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* ---------- Decision + expired SMS ---------- */}
        <div className="flex flex-col gap-cs-6">
          <ReviewPanel
            titleAs="h2"
            state={state}
            edited={edited}
            actor="CRM agent"
            time="14:02:11"
            expiry="expires 14:32"
            title={`Send “${msg.subject}” to 1,200 contacts`}
            explanation="Needs review · send policy. A person must approve any send to more than 500 recipients."
            details={[
              { key: "Policy", value: "Send approval" },
              { key: "Limit", value: "500 recipients" },
              { key: "Actual", value: "1,200 recipients" },
              { key: "Margin", value: "+700 over the limit" },
              { key: "Sends", value: when },
            ]}
            toolCall={{ name: "email.send_bulk", input: { segment: "Spring renewal 2026", recipients: RECIPIENTS, excluded_opted_out: OPTED_OUT, subject: msg.subject, send_at: msg.sendAt } }}
            consequence={
              state === "rejected"
                ? "Nothing was sent. The agent was told why."
                : "Approve queues 1,200 emails once. Sent emails can't be recalled, so check the subject, message and time first."
            }
            signedBy={REVIEWER}
            signedAt={signedAt}
            drawSignature={drawFor !== undefined}
            diff={edited ? diff : undefined}
            countdown={8}
            result={`Queued at ${ranAt} for ${when}, 1,200 recipients. Once sent, emails can't be recalled.`}
            rejectedBy="Sam Reyes"
            rejectedAt={rejectedAt}
            rejectReason={rejectReason || undefined}
            onApprove={() => sign("approved")}
            onEdit={() => { setDraft(msg); setEditOpen(true); }}
            onReject={(reason) => {
              const at = clock();
              setRejectReason(reason);
              setRejectedAt(at);
              setState("rejected");
              add({ id: "em-rej", state: "rejected", summary: `Rejected by Sam Reyes${reason ? ` · ${reason}` : ""} · nothing sent`, actor: REVIEWER.name, time: at });
            }}
            onCancel={() => {
              setState("needs-review");
              add({ id: `em-back-${++seq.current}`, state: "needs-review", label: "Back in review", summary: "Approval cancelled before it ran · nothing sent", actor: REVIEWER.name, time: clock() });
            }}
            onRun={() => {
              const at = clock();
              setRanAt(at);
              setState("executed");
              add({ id: "em-run", state: "executed", summary: `email.send_bulk · queued for ${msg.sendAt} · 1,200 recipients`, actor: "CRM agent", time: at });
            }}
          />

          <section aria-labelledby="sms-title" className="flex flex-col gap-cs-3 rounded-md bg-surface-raised p-cs-5 shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]">
            <div className="flex flex-wrap items-center gap-cs-2">
              <DecisionBadge state="expired" />
              <span className="text-data-xs font-mono text-text-secondary">CRM agent · 13:12:09</span>
              <span className="text-data-xs font-mono text-text-tertiary">expired 13:42:09</span>
            </div>
            <h2 id="sms-title" className="text-heading-3 text-text-primary">SMS reminder to 80 contacts</h2>
            <p className="text-body-m text-text-secondary">
              Nobody reviewed it within 30 minutes, so it expired. <strong className="font-medium text-text-primary">Nothing was sent.</strong> The 80 contacts haven&apos;t received this reminder. No one rejected it.
            </p>
            {smsRequested ? (
              <div role="status" className="flex flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-3 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
                <div><Badge label="Review requested" /></div>
                <p className="text-body-s text-text-secondary">
                  Requested by Sam Reyes. The agent will propose the SMS again with a new 30-minute window. Nothing is sent unless someone approves it.
                </p>
              </div>
            ) : (
              <>
                <p className="text-body-s text-text-secondary">
                  What you can do: request review again. The agent re-proposes the SMS and a new 30-minute window starts. It sends only if a person approves it.
                </p>
                <div>
                  <Button
                    variant="secondary"
                    label="Request review again"
                    onClick={() => {
                      setSmsRequested(true);
                      add({ id: "sms-r", state: "proposed", label: "Review requested again", summary: "SMS reminder · 80 contacts · new 30 min window", actor: REVIEWER.name, time: clock() });
                    }}
                  />
                </div>
              </>
            )}
          </section>
        </div>

        {/* ---------- Log ---------- */}
        <DecisionTimeline
          titleAs="h2"
          title="Agent activity"
          entries={[...trail].reverse()}
          count={`${trail.length} of ${trail.length}`}
          drawSignatureFor={drawFor}
        />
      </div>

      <Dialog
        open={editOpen}
        onOpenChange={setEditOpen}
        title="Edit before running"
        body={
          <div className="flex flex-col gap-cs-4">
            <p>Changes apply to all 1,200 recipients. Saving approves the edited version; the original stays in the activity log. Sent emails can&apos;t be recalled.</p>
            <Input label="Subject" mono={false} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
            <fieldset className="flex flex-col gap-cs-1-5">
              <legend className="mb-cs-1 text-label-m text-text-primary">Send time</legend>
              {SEND_TIMES.map((t) => (
                <label key={t} className="flex items-center gap-cs-2 text-data-s font-mono text-text-primary">
                  <input type="radio" name="send-time" checked={draft.sendAt === t} onChange={() => setDraft({ ...draft, sendAt: t })} className="size-4" />
                  {t}
                </label>
              ))}
            </fieldset>
          </div>
        }
        actions={
          <>
            <DialogClose asChild><Button variant="ghost" label="Back without saving" /></DialogClose>
            <Button variant="secondary" label="Save and approve edited send" onClick={saveEdits} />
          </>
        }
      />
    </main>
  );
}
