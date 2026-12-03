"use client";

import { useEffect, useRef, useState } from "react";
import { Button, DecisionBadge, DState, Panel } from "@/components/ui";

const ORIGINAL = { subject: "Your spring renewal offer", sendTime: "Today 15:00" };
const SEND_TIMES = ["Today 15:00", "Today 16:00", "Tomorrow 09:00"];
const RECIPIENTS = 1200;
const LIMIT = 500;

type Status = "needs-review" | "approved" | "edited" | "rejected";
type Mode = "idle" | "editing" | "rejecting";
type LogRow = {
  id: number;
  time: string;
  actor: string;
  action: string;
  state?: DState;
  outcome: string;
  fresh?: boolean;
};

const INITIAL_LOG: LogRow[] = [
  { id: 4, time: "14:31", actor: "CRM agent", action: "Proposed email “Your spring renewal offer” to 1,200 contacts", state: "needs-review", outcome: "1,200 against a 500 limit. Nothing sent." },
  { id: 3, time: "14:30", actor: "CRM agent", action: "Excluded 37 opted-out contacts from “Spring renewal 2026”", outcome: "Those 37 contacts won’t receive the email." },
  { id: 2, time: "13:42", actor: "Send policy", action: "SMS reminder to 80 contacts", state: "expired", outcome: "Nobody reviewed it within 30 minutes. Nothing sent." },
  { id: 1, time: "13:12", actor: "CRM agent", action: "Proposed SMS reminder to 80 contacts", state: "proposed", outcome: "Waited for review. Review reason: Not logged." },
];

function clock(n: number) {
  const m = 36 + n;
  return `14:${String(m).padStart(2, "0")}`;
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[120px_1fr] gap-3 border-b border-line py-1.5 last:border-b-0">
      <dt className="text-[13px] leading-[18px] text-ink-3">{k}</dt>
      <dd className="m-0 text-[14px]">{children}</dd>
    </div>
  );
}

const mono = "font-mono tabular-nums";

export default function Page() {
  const [status, setStatus] = useState<Status>("needs-review");
  const [mode, setMode] = useState<Mode>("idle");
  const [saved, setSaved] = useState(ORIGINAL);
  const [draft, setDraft] = useState(ORIGINAL);
  const [reason, setReason] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [sms, setSms] = useState<"expired" | "requested">("expired");
  const [log, setLog] = useState<LogRow[]>(INITIAL_LOG);
  const [announce, setAnnounce] = useState("");
  const tick = useRef(0);
  const nextId = useRef(10);

  const cancelRef = useRef<HTMLButtonElement>(null);
  const decisionRef = useRef<HTMLParagraphElement>(null);
  const subjectRef = useRef<HTMLInputElement>(null);
  const editRef = useRef<HTMLButtonElement>(null);
  const rejectRef = useRef<HTMLTextAreaElement>(null);
  const reviewHeadRef = useRef<HTMLHeadingElement>(null);
  const focusAfter = useRef<null | "cancel" | "decision" | "subject" | "reason" | "edit" | "approve" | "head">(null);
  const approveRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const t = focusAfter.current;
    if (!t) return;
    focusAfter.current = null;
    ({
      cancel: cancelRef,
      decision: decisionRef,
      subject: subjectRef,
      reason: rejectRef,
      edit: editRef,
      approve: approveRef,
      head: reviewHeadRef,
    })[t].current?.focus();
  });

  function addLog(row: Omit<LogRow, "id" | "time" | "fresh">, msg: string) {
    tick.current += 1;
    setLog((l) => [{ ...row, id: nextId.current++, time: clock(tick.current), fresh: true }, ...l]);
    setAnnounce(msg);
  }

  const shown = mode === "editing" ? draft : saved;
  const changed = draft.subject.trim() !== saved.subject || draft.sendTime !== saved.sendTime;
  const subjectEmpty = draft.subject.trim() === "";
  const isLive = status === "needs-review";

  function approve() {
    setStatus("approved");
    addLog(
      { actor: "Sam Reyes", action: `Approved email to 1,200 contacts`, state: "approved", outcome: `Sends ${saved.sendTime.toLowerCase()}. Can be cancelled until then.` },
      "Approved. The email sends at the scheduled time. You can cancel until then.",
    );
    focusAfter.current = "cancel";
  }
  function cancelApproval() {
    const wasEdited = status === "edited";
    setStatus("needs-review");
    addLog(
      { actor: "Sam Reyes", action: "Cancelled approval before the send", state: "needs-review", outcome: wasEdited ? "Back in review with your edits kept. Nothing sent." : "Back in review. Nothing sent." },
      "Approval cancelled. Nothing was sent.",
    );
    focusAfter.current = "approve";
  }
  function startEdit() {
    setDraft(saved);
    setMode("editing");
    focusAfter.current = "subject";
  }
  function saveEdit() {
    if (!changed || subjectEmpty) return;
    const before = saved;
    const after = { subject: draft.subject.trim(), sendTime: draft.sendTime };
    const diffs = [
      before.subject !== after.subject && `subject “${before.subject}” → “${after.subject}”`,
      before.sendTime !== after.sendTime && `send time ${before.sendTime} → ${after.sendTime}`,
    ].filter(Boolean);
    setSaved(after);
    setStatus("edited");
    setMode("idle");
    addLog(
      { actor: "Sam Reyes", action: "Edited and approved email before sending", state: "edited", outcome: `${diffs.join("; ")}. Sends ${after.sendTime.toLowerCase()}.` },
      "Edited and approved. The email sends at the scheduled time. You can cancel until then.",
    );
    focusAfter.current = "cancel";
  }
  function reject() {
    setStatus("rejected");
    setMode("idle");
    addLog(
      { actor: "Sam Reyes", action: "Rejected email to 1,200 contacts", state: "rejected", outcome: `Nothing sent.${rejectReason.trim() ? ` Reason: ${rejectReason.trim()}` : " No reason given."}` },
      "Rejected. Nothing was sent.",
    );
    focusAfter.current = "decision";
  }
  function requestSms() {
    setSms("requested");
    addLog(
      { actor: "Sam Reyes", action: "Requested review again for SMS reminder to 80 contacts", state: "needs-review", outcome: "Waiting for a person. Nothing sent." },
      "Review requested again for the SMS reminder. Nothing was sent.",
    );
  }

  const cancelWindowOpen = status === "approved" || status === "edited";

  return (
    <main className="mx-auto w-full max-w-[1440px] px-10 py-8">
      <div aria-live="polite" role="status" className="sr-only">{announce}</div>

      <header className="mb-6 flex items-end justify-between">
        <div>
          <p className="text-[11px] font-medium uppercase leading-3 tracking-[0.06em] text-ink-3">CRM agent · Marketing operations</p>
          <h1 className="mt-2 text-[28px] font-semibold leading-[34px] tracking-[-0.015em]">Approvals</h1>
        </div>
        <p className="text-[13px] text-ink-3">
          Reviewer <span className="text-ink">Sam Reyes</span> · all data is fictional
        </p>
      </header>

      {/* Run status banner */}
      <div
        className={`mb-6 flex items-center justify-between gap-4 rounded-md border px-4 py-3 ${
          isLive ? "border-attn-bd bg-attn-bg" : "border-line bg-raised"
        }`}
      >
        <div className="flex items-center gap-3">
          <svg width="20" height="20" viewBox="0 0 16 16" aria-hidden="true" className={isLive ? "text-attn-fg" : "text-neutral-fg"}>
            <rect x="1.75" y="1.75" width="12.5" height="12.5" rx="1" fill="none" stroke="currentColor" strokeWidth="1.5" />
            {isLive ? <path d="M8 1.75h6.25v12.5H8z" fill="currentColor" /> : <rect x="5" y="5" width="6" height="6" fill="currentColor" />}
          </svg>
          <p className="text-[14px]">
            <strong className={`font-semibold ${isLive ? "text-attn-fg" : "text-ink"}`}>
              {isLive ? "Waiting for review" : status === "rejected" ? "Completed" : "Scheduled"}
            </strong>
            <span className="text-ink-2">
              {isLive && " · 1 send needs a person. Nothing goes out until you approve it."}
              {cancelWindowOpen && ` · Email sends ${saved.sendTime.toLowerCase()}. You can cancel until then.`}
              {status === "rejected" && " · Email rejected. Nothing was sent."}
            </span>
          </p>
        </div>
        {isLive && (
          <Button onClick={() => reviewHeadRef.current?.focus()}>
            Go to review
          </Button>
        )}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_480px] gap-6">
        {/* LEFT: what will be sent */}
        <div className="flex min-w-0 flex-col gap-6">
          <Panel
            id="send-h"
            title="What will be sent"
            aside={<span className="text-[13px] text-ink-3">Email · proposed by CRM agent at <span className={mono}>14:31</span></span>}
          >
            <dl className="m-0">
              <Row k="Recipients">
                <span className={`${mono} text-[14px]`}>1,200</span> contacts
                <span className="ml-2 text-[13px] text-ink-3">
                  <span className={mono}>37</span> opted-out contacts excluded
                </span>
              </Row>
              <Row k="Segment">Spring renewal 2026</Row>
              <Row k="Subject">
                <span className={mode === "editing" && draft.subject !== saved.subject ? "text-ink" : ""}>{shown.subject || <em className="text-ink-3">Empty</em>}</span>
              </Row>
              <Row k="From"><span className={mono}>renewals@brightside.example</span></Row>
              <Row k="Sends">
                <span className={mono}>{shown.sendTime}</span>
                {shown.sendTime !== ORIGINAL.sendTime && <span className="ml-2 text-[13px] text-ink-3">Agent proposed {ORIGINAL.sendTime}</span>}
              </Row>
            </dl>

            <h3 className="mb-2 mt-4 text-[11px] font-medium uppercase leading-3 tracking-[0.06em] text-ink-3">
              Message preview{mode === "editing" && " · with your changes, not saved yet"}
            </h3>
            <div className="rounded-sm border border-line-default bg-inset p-5">
              <div className="mx-auto max-w-[560px]">
                <p className="mb-3 border-b border-line pb-3 text-[13px] text-ink-3">
                  Subject: <span className="text-ink">{shown.subject || "Empty"}</span>
                </p>
                <p className="text-[14px] leading-6 text-ink">Hi {"{first name}"},</p>
                <p className="mt-3 max-w-[680px] text-[14px] leading-6 text-ink-2">
                  Your Brightside plan renews on <span className={mono}>30 April</span>. Renew before then and we’ll take{" "}
                  <span className={mono}>15%</span> off your next <span className={mono}>12</span> months.
                </p>
                <p className="mt-3 text-[14px] leading-6">
                  <span className="underline underline-offset-2">Renew my plan</span>
                </p>
                <p className="mt-3 text-[14px] leading-6 text-ink-2">Thanks for being with us,<br />The Brightside team</p>
                <p className="mt-5 border-t border-line pt-3 text-[12px] leading-4 text-ink-3">
                  You’re receiving this because you’re a Brightside customer.{" "}
                  <span className="underline underline-offset-2">Unsubscribe</span> · Brightside Co., 12 Example Street
                </p>
              </div>
            </div>
            <p className="mt-2 text-[12px] leading-4 text-ink-3">
              Names are filled in per contact when it sends. Preview shows the template.
            </p>
          </Panel>

          <Panel id="log-h" title="Agent activity" aside={<span className="text-[13px] text-ink-3">Newest first</span>}>
            <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Agent activity log">
              <table className="w-full border-collapse text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line text-ink-3">
                    <th scope="col" className="w-16 px-2 py-1 font-medium">Time</th>
                    <th scope="col" className="w-28 px-2 py-1 font-medium">Actor</th>
                    <th scope="col" className="px-2 py-1 font-medium">Action</th>
                    <th scope="col" className="w-[150px] px-2 py-1 font-medium">State</th>
                    <th scope="col" className="px-2 py-1 font-medium">Outcome</th>
                  </tr>
                </thead>
                <tbody>
                  {log.map((r) => (
                    <tr key={r.id} className={`border-b border-line align-top last:border-b-0 ${r.fresh ? "row-in" : ""}`}>
                      <td className={`${mono} px-2 py-2 text-ink-2`}>{r.time}</td>
                      <td className="px-2 py-2">{r.actor}</td>
                      <td className="px-2 py-2 text-ink">{r.action}</td>
                      <td className="px-2 py-1.5">{r.state ? <DecisionBadge state={r.state} /> : <span className="text-ink-3">Recorded</span>}</td>
                      <td className="px-2 py-2 text-ink-2">{r.outcome}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>
        </div>

        {/* RIGHT: review + SMS */}
        <div className="flex flex-col gap-6">
          <section aria-labelledby="review-h" className="rounded-md border border-line bg-raised">
            <header className="flex min-h-11 items-center justify-between gap-3 border-b border-line px-3 py-2">
              <h2 id="review-h" ref={reviewHeadRef} tabIndex={-1} className="text-[16px] font-semibold leading-[22px] tracking-[-0.005em] outline-offset-4">
                Review this send
              </h2>
              <DecisionBadge state={status} />
            </header>
            <div className="p-3">
              <p className="text-[14px] text-ink-2">
                {isLive && (
                  <>
                    <strong className="font-semibold text-ink">Needs review · Send policy.</strong> A person approves any send over{" "}
                    <span className={mono}>500</span> recipients. <span className={mono}>1,200</span> against a{" "}
                    <span className={mono}>500</span> limit.
                  </>
                )}
                {cancelWindowOpen && <>Nothing has gone out yet. It sends {saved.sendTime.toLowerCase()}.</>}
                {status === "rejected" && <>The CRM agent can propose a new send. This one will not go out.</>}
              </p>

              <dl className="mt-3 grid grid-cols-4 gap-px overflow-hidden rounded-sm border border-line bg-line">
                {[
                  ["Rule", "Over 500"],
                  ["Limit", "500"],
                  ["Actual", "1,200"],
                  ["Margin", "+700"],
                ].map(([k, v]) => (
                  <div key={k} className="bg-inset px-2.5 py-2">
                    <dt className="text-[11px] font-medium uppercase leading-3 tracking-[0.06em] text-ink-3">{k}</dt>
                    <dd className={`${mono} m-0 mt-1 text-[16px] leading-6 ${k === "Margin" ? "text-attn-fg" : "text-ink"}`}>{v}</dd>
                  </div>
                ))}
              </dl>
              <p className="mt-1.5 text-[12px] leading-4 text-ink-3">Margin: over the limit by 700 recipients.</p>

              <h3 className="mb-1 mt-4 text-[11px] font-medium uppercase leading-3 tracking-[0.06em] text-ink-3">Agent checks · 4 of 4 done</h3>
              <ul className="m-0 list-none p-0 text-[13px]">
                {[
                  ["1,200 recipients selected", "Done"],
                  ["37 opted-out contacts excluded", "Done"],
                  ["Unsubscribe link in message", "Passed"],
                  ["Sender domain", "Passed"],
                ].map(([t, r]) => (
                  <li key={t} className="flex items-center justify-between border-b border-line py-1 last:border-b-0">
                    <span className="flex items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true" className="text-pos-fg"><path d="M3.5 8.5l3 3 6-6.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
                      {t}
                    </span>
                    <span className="text-ink-3">{r}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-1.5 text-[12px] leading-4 text-ink-3">The checks passed. The policy still requires a person to decide.</p>

              {/* actions by state */}
              {isLive && mode === "idle" && (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="mb-3 text-[13px] leading-[18px] text-ink">
                    A sent email can’t be recalled. After it sends, all <span className={mono}>1,200</span> contacts have it. Until{" "}
                    <span className={mono}>{saved.sendTime.toLowerCase()}</span> you can cancel an approval.
                  </p>
                  <div className="flex items-center gap-2">
                    <Button variant="primary" ref={approveRef} onClick={approve} id="approve-btn" aria-describedby="approve-note">
                      Approve
                    </Button>
                    <Button onClick={startEdit} ref={editRef}>Edit before running</Button>
                    <Button onClick={() => { setRejectReason(""); setMode("rejecting"); focusAfter.current = "reason"; }}>Reject</Button>
                  </div>
                  <p id="approve-note" className="sr-only">Approving schedules the send. Nothing goes out until the send time.</p>
                </div>
              )}

              {isLive && mode === "editing" && (
                <form
                  className="mt-4 border-t border-line pt-3"
                  onSubmit={(e) => { e.preventDefault(); saveEdit(); }}
                  onKeyDown={(e) => { if (e.key === "Escape") { setMode("idle"); focusAfter.current = "edit"; } }}
                >
                  <div className="flex flex-col gap-3">
                    <label className="flex flex-col gap-1 text-[13px] font-medium">
                      Subject
                      <input
                        ref={subjectRef}
                        value={draft.subject}
                        onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                        aria-invalid={subjectEmpty}
                        aria-describedby={subjectEmpty ? "subj-err" : undefined}
                        className="h-9 rounded-sm border border-line-strong bg-inset px-3 text-[14px] font-normal text-ink"
                      />
                      {subjectEmpty && <span id="subj-err" className="text-[12px] font-normal text-attn-fg">The subject can’t be empty.</span>}
                    </label>
                    <label className="flex flex-col gap-1 text-[13px] font-medium">
                      Send time
                      <select
                        value={draft.sendTime}
                        onChange={(e) => setDraft({ ...draft, sendTime: e.target.value })}
                        className="h-9 rounded-sm border border-line-strong bg-inset px-2 font-mono text-[14px] font-normal text-ink"
                      >
                        {SEND_TIMES.map((t) => <option key={t}>{t}</option>)}
                      </select>
                    </label>
                  </div>
                  <p className="mt-3 text-[13px] leading-[18px]">
                    Recipients and segment stay as proposed. Saving approves the changed version. A sent email can’t be recalled.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Button
                      variant="primary"
                      type="submit"
                      aria-disabled={!changed || subjectEmpty}
                      aria-describedby="save-hint"
                      onClick={(e) => { if (!changed || subjectEmpty) e.preventDefault(); }}
                    >
                      Save and approve
                    </Button>
                    <Button type="button" onClick={() => { setMode("idle"); focusAfter.current = "edit"; }}>Discard changes</Button>
                  </div>
                  <p id="save-hint" className="mt-2 text-[12px] leading-4 text-ink-3">
                    {changed ? "Esc discards changes. It never approves." : "Change the subject or send time to save. Esc discards."}
                  </p>
                </form>
              )}

              {isLive && mode === "rejecting" && (
                <form
                  className="mt-4 border-t border-line pt-3"
                  onSubmit={(e) => { e.preventDefault(); reject(); }}
                  onKeyDown={(e) => { if (e.key === "Escape") { setMode("idle"); focusAfter.current = "edit"; } }}
                >
                  <label className="flex flex-col gap-1 text-[13px] font-medium">
                    Reason (optional)
                    <textarea
                      ref={rejectRef}
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                      rows={3}
                      className="rounded-sm border border-line-strong bg-inset px-3 py-2 text-[14px] font-normal text-ink"
                    />
                  </label>
                  <p className="mt-2 text-[13px] leading-[18px]">
                    This rejects “{saved.subject}” to <span className={mono}>1,200</span> contacts. Nothing will be sent. The agent’s proposal stays in the log.
                  </p>
                  <div className="mt-3 flex items-center gap-2">
                    <Button type="submit">Reject email</Button>
                    <Button type="button" onClick={() => { setMode("idle"); focusAfter.current = "edit"; }}>Keep reviewing</Button>
                  </div>
                </form>
              )}

              {cancelWindowOpen && (
                <div className="mt-4 border-t border-line pt-3">
                  <div className="flex items-start gap-3">
                    <svg width="44" height="24" viewBox="0 0 44 24" aria-hidden="true" className="countersign-stroke mt-0.5 shrink-0 text-pos-fg">
                      <path d="M2 17c4-9 7-12 9-10s-3 12 0 11 4-9 7-8-1 7 2 7 5-5 8-5 4 3 6 2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                    <p ref={decisionRef} tabIndex={-1} className="text-[14px]">
                      <strong className="font-semibold">
                        {status === "edited" ? "Edited and approved by Sam Reyes" : "Approved by Sam Reyes"}
                      </strong>
                      <br />
                      <span className="text-ink-2">
                        Sends <span className={mono}>{saved.sendTime.toLowerCase()}</span> to <span className={mono}>1,200</span> contacts.
                        Once it sends it can’t be recalled. You can cancel until then.
                      </span>
                    </p>
                  </div>

                  {status === "edited" && (
                    <table className="mt-3 w-full border-collapse text-[13px]">
                      <caption className="sr-only">What you changed</caption>
                      <thead>
                        <tr className="text-left text-ink-3">
                          <th scope="col" className="px-2 py-1 font-medium">Field</th>
                          <th scope="col" className="px-2 py-1 font-medium">Agent proposed</th>
                          <th scope="col" className="px-2 py-1 font-medium">Sam Reyes set</th>
                        </tr>
                      </thead>
                      <tbody>
                        {([
                          ["Subject", ORIGINAL.subject, saved.subject],
                          ["Send time", ORIGINAL.sendTime, saved.sendTime],
                        ] as const).map(([f, a, b]) => (
                          <tr key={f} className="border-t border-line align-top">
                            <th scope="row" className="px-2 py-1.5 text-left font-medium">{f}</th>
                            <td className="px-2 py-1.5 text-ink-3">{a === b ? <>{a} <span className="text-[12px]">Unchanged</span></> : <><span aria-hidden="true">− </span><s>{a}</s></>}</td>
                            <td className="px-2 py-1.5">{a === b ? <span className="text-ink-3">Unchanged</span> : <><span aria-hidden="true">+ </span>{b}</>}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}

                  <div className="mt-3 flex items-center gap-2">
                    <Button ref={cancelRef} onClick={cancelApproval}>Cancel approval</Button>
                  </div>
                </div>
              )}

              {status === "rejected" && (
                <div className="mt-4 border-t border-line pt-3">
                  <p ref={decisionRef} tabIndex={-1} className="text-[14px]">
                    <strong className="font-semibold">Rejected by Sam Reyes.</strong>{" "}
                    <span className="text-ink-2">
                      Nothing was sent to the <span className={mono}>1,200</span> contacts.
                      {rejectReason.trim() ? ` Reason: ${rejectReason.trim()}` : " No reason given."}
                    </span>
                  </p>
                </div>
              )}
            </div>
          </section>

          <Panel
            id="sms-h"
            title="Expired: SMS reminder"
            aside={<DecisionBadge state={sms === "expired" ? "expired" : "needs-review"} />}
          >
            {sms === "expired" ? (
              <>
                <p className="text-[14px]">
                  <strong className="font-semibold">Nobody reviewed it, so it expired at <span className={mono}>13:42</span>.</strong>{" "}
                  <span className="text-ink-2">Nothing was sent to the <span className={mono}>80</span> contacts.</span>
                </p>
                <dl className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-sm border border-line bg-line">
                  {[
                    ["Proposed", "13:12"],
                    ["Review window", "30 min"],
                    ["Sent to", "0 of 80"],
                  ].map(([k, v]) => (
                    <div key={k} className="bg-inset px-2.5 py-2">
                      <dt className="text-[11px] font-medium uppercase leading-3 tracking-[0.06em] text-ink-3">{k}</dt>
                      <dd className={`${mono} m-0 mt-1 text-[14px] leading-5`}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-3 text-[13px] leading-[18px] text-ink-2">
                  This isn’t a rejection. No one decided on it. Requesting review again sends it back to a person. It sends only if they approve it.
                </p>
                <div className="mt-3">
                  <Button onClick={requestSms}>Request review again</Button>
                </div>
              </>
            ) : (
              <p className="text-[14px]">
                <strong className="font-semibold">Review requested again by Sam Reyes at <span className={mono}>{clock(tick.current)}</span>.</strong>{" "}
                <span className="text-ink-2">
                  It waits for a person to decide. Nothing has been sent to the <span className={mono}>80</span> contacts.
                  The earlier review window was <span className={mono}>30</span> minutes.
                </span>
              </p>
            )}
          </Panel>
        </div>
      </div>
    </main>
  );
}
