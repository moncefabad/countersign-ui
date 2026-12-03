"use client";

import { useEffect, useState } from "react";
import { CheckIcon, Glyph, RunGlyph, type DecisionState } from "./glyph";
import { Button, DecisionBadge, Fact, Overline, Panel } from "./ui";

/* ---------- fictional data ---------- */

const ORIGINAL = { subject: "Your spring renewal offer", sendAt: "today-1500" };
const SEND_OPTIONS: Record<string, string> = {
  "today-1500": "Today 15:00",
  "today-1600": "Today 16:00",
  "tomorrow-0900": "Tomorrow 09:00",
};
const RECIPIENTS = 1200;
const LIMIT = 500;
const OPTED_OUT = 37;
const EXPIRES_AT = 14 * 60 + 32; // review window: 30 min from the 14:02 proposal
const START_NOW = 14 * 60 + 12;
const SUBJECT_MAX = 78;

const fmt = (m: number) =>
  `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

type EmailStatus = "needs-review" | "approved" | "edited" | "rejected";
type SmsStatus = "expired" | "re-requested";
type Mode = "view" | "editing" | "rejecting";

type LogEntry = {
  id: string;
  time: string;
  action: string;
  state: DecisionState;
  actor: string;
  human?: boolean;
  outcome: string;
  fresh?: boolean;
};

const INITIAL_LOG: LogEntry[] = [
  {
    id: "l3",
    time: "14:02",
    action: "Email “Your spring renewal offer” to 1,200 contacts",
    state: "needs-review",
    actor: "CRM agent",
    outcome: "Held for a person: 1,200 recipients against a 500 limit. Nothing sent.",
  },
  {
    id: "l2",
    time: "13:42",
    action: "SMS reminder to 80 contacts",
    state: "expired",
    actor: "Review window",
    outcome: "Nobody reviewed it within 30 minutes. Not sent: 0 of 80.",
  },
  {
    id: "l1",
    time: "13:12",
    action: "SMS reminder to 80 contacts",
    state: "needs-review",
    actor: "CRM agent",
    outcome: "Proposed and sent to review. Expired at 13:42.",
  },
];

/* ---------- screen ---------- */

export default function ReviewScreen() {
  const [now, setNow] = useState(START_NOW);
  const [status, setStatus] = useState<EmailStatus>("needs-review");
  const [mode, setMode] = useState<Mode>("view");
  const [subject, setSubject] = useState(ORIGINAL.subject);
  const [sendAt, setSendAt] = useState(ORIGINAL.sendAt);
  const [draftSubject, setDraftSubject] = useState(ORIGINAL.subject);
  const [draftSendAt, setDraftSendAt] = useState(ORIGINAL.sendAt);
  const [triedSave, setTriedSave] = useState(false);
  const [reason, setReason] = useState("");
  const [decidedAt, setDecidedAt] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState("");
  const [sms, setSms] = useState<SmsStatus>("expired");
  const [smsAt, setSmsAt] = useState<string | null>(null);
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [announce, setAnnounce] = useState("");
  const [focusId, setFocusId] = useState<string | null>(null);

  useEffect(() => {
    if (focusId) {
      document.getElementById(focusId)?.focus();
      setFocusId(null);
    }
  }, [focusId]);

  const addLog = (e: Omit<LogEntry, "id" | "time" | "fresh">, message: string) => {
    const time = fmt(now);
    setLog((l) => [{ ...e, id: `n${l.length}-${now}`, time, fresh: true }, ...l]);
    setNow((n) => n + 1);
    setAnnounce(message);
    return time;
  };

  const sendLabel = SEND_OPTIONS[sendAt];
  const changed = subject !== ORIGINAL.subject || sendAt !== ORIGINAL.sendAt;
  const minsLeft = EXPIRES_AT - now;
  const pending = status === "needs-review";

  /* actions */
  const approve = () => {
    const edited = changed;
    const t = addLog(
      {
        action: "Email “" + subject + "” to 1,200 contacts",
        state: edited ? "edited" : "approved",
        actor: "You",
        human: true,
        outcome: `${edited ? "Edited and approved" : "Approved"} by you. Scheduled for ${sendLabel.toLowerCase()}; can be cancelled until it sends.`,
      },
      `Approved. The email is scheduled for ${sendLabel}. You can cancel until it sends.`,
    );
    setDecidedAt(t);
    setStatus(edited ? "edited" : "approved");
    setMode("view");
    setFocusId("cancel-approval");
  };

  const saveEdit = () => {
    setTriedSave(true);
    if (draftSubject.trim() === "") {
      setFocusId("subject-input");
      return;
    }
    const s = draftSubject.trim();
    const edited = s !== ORIGINAL.subject || draftSendAt !== ORIGINAL.sendAt;
    const t = addLog(
      {
        action: "Email “" + s + "” to 1,200 contacts",
        state: edited ? "edited" : "approved",
        actor: "You",
        human: true,
        outcome: `${edited ? "Edited and approved" : "Approved"} by you. Scheduled for ${SEND_OPTIONS[draftSendAt].toLowerCase()}; can be cancelled until it sends.`,
      },
      `Edited and approved. The email is scheduled for ${SEND_OPTIONS[draftSendAt]}.`,
    );
    setSubject(s);
    setSendAt(draftSendAt);
    setDecidedAt(t);
    setStatus(edited ? "edited" : "approved");
    setMode("view");
    setFocusId("cancel-approval");
  };

  const cancelApproval = () => {
    addLog(
      {
        action: "Email “" + subject + "” to 1,200 contacts",
        state: "needs-review",
        actor: "You",
        human: true,
        outcome: "Approval cancelled by you before it sent. Back in review. Nothing sent.",
      },
      "Approval cancelled. The email is back in review and nothing was sent.",
    );
    setStatus("needs-review");
    setFocusId("approve-btn");
  };

  const confirmReject = () => {
    const r = rejectReason.trim();
    const t = addLog(
      {
        action: "Email “" + subject + "” to 1,200 contacts",
        state: "rejected",
        actor: "You",
        human: true,
        outcome: `Rejected by you${r ? `: ${r}` : " (no reason given)"}. Nothing sent.`,
      },
      "Rejected. Nothing was sent.",
    );
    setDecidedAt(t);
    setReason(r);
    setStatus("rejected");
    setMode("view");
    setFocusId("decision-line");
  };

  const requestAgain = () => {
    const t = addLog(
      {
        action: "SMS reminder to 80 contacts",
        state: "proposed",
        actor: "You",
        human: true,
        outcome: "Review requested again by you. Nothing sent until a person approves it.",
      },
      "Review requested again for the SMS reminder. Nothing was sent.",
    );
    setSmsAt(t);
    setSms("re-requested");
    setFocusId("sms-status");
  };

  const openEdit = () => {
    setDraftSubject(subject);
    setDraftSendAt(sendAt);
    setTriedSave(false);
    setMode("editing");
    setFocusId("subject-input");
  };
  const closeMode = (focus: string) => {
    setMode("view");
    setFocusId(focus);
  };

  /* banner */
  const banner =
    status === "needs-review"
      ? {
          run: "waiting" as const,
          label: "Waiting for review",
          text: `1 send needs your decision before ${SEND_OPTIONS[sendAt].toLowerCase()}. Review expires at ${fmt(EXPIRES_AT)}.`,
          tone: "text-st-attn-fg border-st-attn-bd bg-st-attn-bg",
        }
      : status === "rejected"
        ? {
            run: "cancelled" as const,
            label: "Cancelled",
            text: "You rejected the send. Nothing was sent.",
            tone: "text-st-neutral-fg border-st-neutral-bd bg-st-neutral-bg",
          }
        : {
            run: "ready" as const,
            label: "Ready",
            text: `Approved. Sends ${sendLabel.toLowerCase()}. You can cancel until then.`,
            tone: "text-st-neutral-fg border-st-neutral-bd bg-st-neutral-bg",
          };

  return (
    <div className="mx-auto min-h-screen max-w-[1440px] px-10 pb-16">
      <header className="flex h-16 items-center justify-between">
        <div className="flex items-baseline gap-3">
          <h1 className="text-heading-3 text-ink">Send review</h1>
          <span className="text-body-s text-ink-3">CRM agent · Marketing operations</span>
        </div>
        <div className="flex items-center gap-2 text-body-s text-ink-3">
          <span>Now</span>
          <span className="font-mono text-data-s text-ink-2">{fmt(now)}</span>
        </div>
      </header>

      {/* Run status banner */}
      <div
        className={`flex min-h-12 items-center gap-3 rounded-md border px-4 py-2 ${banner.tone}`}
        role="status"
      >
        <RunGlyph state={banner.run === "ready" ? "ready" : banner.run} size={18} />
        <span className="text-label-m">{banner.label}</span>
        <span className="text-body-s text-ink-2">
          {banner.text}
          {sms === "expired" && " 1 earlier proposal expired and wasn’t sent."}
        </span>
        <div className="ml-auto">
          {pending && (
            <Button onClick={() => setFocusId("review-heading")}>Go to review</Button>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_480px] items-start gap-6">
        {/* LEFT: what will be sent + expired SMS */}
        <div className="flex min-w-0 flex-col gap-6">
          <Panel aria-labelledby="sent-h" className="p-3">
            <div className="flex items-center justify-between">
              <h2 id="sent-h" className="text-heading-4 text-ink">
                What will be sent
              </h2>
              <div className="flex items-center gap-2">
                {changed && (
                  <span className="rounded-full border border-line-strong px-2 py-0.5 font-mono text-[11px] font-medium uppercase leading-[14px] tracking-[0.04em] text-ink-2">
                    Edited
                  </span>
                )}
                <DecisionBadge state={status} />
              </div>
            </div>

            <dl className="mt-3 grid grid-cols-4 gap-4 border-y border-line-subtle py-3">
              <Fact label="Recipients" sub={`${OPTED_OUT} opted-out contacts excluded`}>
                <div className="font-mono text-metric-l text-ink">1,200</div>
              </Fact>
              <Fact label="Segment">
                <div className="text-body-m text-ink">Spring renewal 2026</div>
              </Fact>
              <Fact label="Channel">
                <div className="text-body-m text-ink">Email · bulk send</div>
              </Fact>
              <Fact label="Sends" sub="Local time">
                <div className="font-mono text-data-s text-ink">{sendLabel}</div>
              </Fact>
            </dl>

            <div className="mt-3">
              <Overline>Message preview</Overline>
              <div className="mt-2 rounded-sm border border-line-default bg-inset">
                <div className="grid grid-cols-[64px_1fr] gap-x-3 gap-y-1 border-b border-line-subtle px-4 py-3 text-body-s">
                  <span className="text-ink-3">Subject</span>
                  <span className="text-body-m font-medium text-ink">{subject}</span>
                  <span className="text-ink-3">From</span>
                  <span className="text-ink-2">Renewals team</span>
                  <span className="text-ink-3">To</span>
                  <span className="text-ink-2">
                    Sample contact: Dana Whitfield (previewing 1 of{" "}
                    <span className="font-mono text-data-xs">1,200</span>)
                  </span>
                </div>
                <div className="max-w-[680px] space-y-3 px-4 py-4 text-body-m text-ink-2">
                  <p>Hi Dana,</p>
                  <p>
                    Your plan comes up for renewal this spring. Renew in the next 14 days and keep your current
                    rate for another 12 months.
                  </p>
                  <p>
                    <span className="inline-flex h-8 items-center rounded-full border border-line-strong px-3 text-label-m text-ink">
                      Review your renewal
                    </span>
                  </p>
                  <p>Questions? Reply to this email and the renewals team will help.</p>
                  <p className="border-t border-line-subtle pt-3 text-caption text-ink-3">
                    You’re receiving this because you’re a customer. <span className="underline">Unsubscribe</span>
                  </p>
                </div>
              </div>
            </div>
          </Panel>

          {/* Expired SMS */}
          <Panel aria-labelledby="sms-h" className="p-3">
            <div className="flex items-center justify-between">
              <h2 id="sms-h" className="text-heading-4 text-ink">
                SMS reminder to 80 contacts
              </h2>
              <DecisionBadge state={sms === "expired" ? "expired" : "proposed"} />
            </div>

            <div
              id="sms-status"
              tabIndex={-1}
              className="mt-3 text-body-m text-ink"
            >
              {sms === "expired" ? (
                <>
                  Nobody reviewed it within 30 minutes, so it expired at{" "}
                  <span className="font-mono text-data-s">13:42</span>. It wasn’t sent: 0 of 80 contacts received it.
                </>
              ) : (
                <>
                  Review requested by you at <span className="font-mono text-data-s">{smsAt}</span>. It’s a new
                  proposal and nothing has been sent. The expired one stays on the record.
                </>
              )}
            </div>

            <dl className="mt-3 grid grid-cols-4 gap-4 border-t border-line-subtle pt-3">
              <Fact label="Recipients">
                <div className="font-mono text-data-s text-ink">80</div>
              </Fact>
              <Fact label="Proposed">
                <div className="font-mono text-data-s text-ink">13:12</div>
              </Fact>
              <Fact label="Expired">
                <div className="font-mono text-data-s text-ink">13:42 · 30 min window</div>
              </Fact>
              <Fact label="Delivered">
                <div className="font-mono text-data-s text-ink">0 of 80</div>
              </Fact>
            </dl>

            <div className="mt-3 flex items-center gap-4 border-t border-line-subtle pt-3">
              {sms === "expired" ? (
                <>
                  <Button onClick={requestAgain}>Request review again</Button>
                  <p className="text-body-s text-ink-3">
                    Starts a new 30-minute review. Nothing sends until a person approves it.
                  </p>
                </>
              ) : (
                <p className="text-body-s text-ink-3">
                  Waiting for the agent to re-propose it. It will appear here as Needs review.
                </p>
              )}
            </div>
          </Panel>
        </div>

        {/* RIGHT: review panel */}
        <Panel
          aria-labelledby="review-heading"
          className="sticky top-4 p-3"
          onKeyDown={(e) => {
            if (e.key === "Escape" && mode === "editing") {
              e.stopPropagation();
              closeMode("edit-btn");
            } else if (e.key === "Escape" && mode === "rejecting") {
              e.stopPropagation();
              closeMode("reject-btn");
            }
          }}
        >
          <div className="flex items-center justify-between">
            <DecisionBadge state={status} />
            <span className="text-caption text-ink-3">
              Proposed by CRM agent · <span className="font-mono text-data-xs">14:02</span>
            </span>
          </div>

          <h2 id="review-heading" tabIndex={-1} className="mt-3 text-heading-4 text-ink">
            {pending ? "This send needs a person’s approval" : "Send decision"}
          </h2>

          {/* Why it needs review */}
          <p className="mt-1 text-body-s text-ink-2">
            Needs review · Send approval policy. A person must approve any send to more than 500 recipients.{" "}
            <span className="font-mono text-data-xs">1,200</span> against a{" "}
            <span className="font-mono text-data-xs">500</span> limit, over by{" "}
            <span className="font-mono text-data-xs">700</span>.
            {pending && (
              <>
                {" "}
                Expires at <span className="font-mono text-data-xs">{fmt(EXPIRES_AT)}</span> (
                <span className="font-mono text-data-xs">{minsLeft}</span> min left).
              </>
            )}
          </p>

          <dl className="mt-3 grid grid-cols-4 gap-2 rounded-sm border border-line-subtle bg-inset p-3">
            <Fact label="Rule">
              <div className="text-body-s text-ink">Over 500</div>
            </Fact>
            <Fact label="Limit">
              <div className="font-mono text-data-s text-ink">{LIMIT}</div>
            </Fact>
            <Fact label="Actual">
              <div className="font-mono text-data-s text-ink">{RECIPIENTS.toLocaleString("en-US")}</div>
            </Fact>
            <Fact label="Margin">
              <div className="font-mono text-data-s text-st-attn-fg">+700 over</div>
            </Fact>
          </dl>

          <ul className="mt-3 divide-y divide-line-subtle border-y border-line-subtle text-body-s">
            {[
              ["Recipients selected", "1,200"],
              ["Opted-out contacts excluded", "37"],
              ["Unsubscribe link", "Present"],
              ["Sender domain", "Verified"],
            ].map(([k, v]) => (
              <li key={k} className="flex h-7 items-center gap-2">
                <span className="text-st-pos-fg">
                  <CheckIcon />
                </span>
                <span className="text-ink-2">{k}</span>
                <span className="ml-auto font-mono text-data-xs text-ink-3">{v}</span>
                <span className="w-14 text-right text-label-s text-st-pos-fg">Passed</span>
              </li>
            ))}
            <li className="flex h-7 items-center gap-2">
              <span className="text-st-attn-fg">
                <Glyph state="needs-review" size={16} />
              </span>
              <span className="text-ink-2">Send approval policy</span>
              <span className="ml-auto font-mono text-data-xs text-ink-3">1,200 &gt; 500</span>
              <span className="w-14 text-right text-label-s text-st-attn-fg">Review</span>
            </li>
          </ul>
          <p className="mt-2 text-caption text-ink-3">
            These checks don’t cover the wording or the offer. Read the preview before you decide.
          </p>

          {/* Decision area */}
          <div className="mt-3 border-t border-line-subtle pt-3">
            {pending && mode === "view" && (
              <>
                <p className="text-body-s text-ink">
                  Sent emails can’t be recalled. Approving schedules the send for{" "}
                  <span className="font-mono text-data-xs">{sendLabel}</span>. You can cancel until it sends.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Button id="approve-btn" variant="primary" onClick={approve}>
                    Approve
                  </Button>
                  <Button id="edit-btn" onClick={openEdit}>
                    Edit before running
                  </Button>
                  <Button
                    id="reject-btn"
                    onClick={() => {
                      setRejectReason("");
                      setMode("rejecting");
                      setFocusId("reject-reason");
                    }}
                  >
                    Reject
                  </Button>
                </div>
              </>
            )}

            {pending && mode === "editing" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  saveEdit();
                }}
                noValidate
              >
                <div className="space-y-3">
                  <div>
                    <label htmlFor="subject-input" className="text-label-m text-ink">
                      Subject
                    </label>
                    <input
                      id="subject-input"
                      value={draftSubject}
                      maxLength={SUBJECT_MAX}
                      onChange={(e) => setDraftSubject(e.target.value)}
                      aria-invalid={triedSave && draftSubject.trim() === ""}
                      aria-describedby="subject-hint"
                      className="mt-1 h-8 w-full rounded-sm border border-line-strong bg-inset px-2 text-body-m text-ink"
                    />
                    <div id="subject-hint" className="mt-1 flex justify-between text-caption text-ink-3">
                      <span className={triedSave && draftSubject.trim() === "" ? "text-st-neg-fg" : ""}>
                        {triedSave && draftSubject.trim() === "" ? "The subject is empty. Add a subject to approve." : "Shown in the inbox."}
                      </span>
                      <span className="font-mono text-data-xs">
                        {draftSubject.length}/{SUBJECT_MAX}
                      </span>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="send-select" className="text-label-m text-ink">
                      Send time
                    </label>
                    <select
                      id="send-select"
                      value={draftSendAt}
                      onChange={(e) => setDraftSendAt(e.target.value)}
                      className="mt-1 h-8 w-full rounded-sm border border-line-strong bg-inset px-2 text-body-m text-ink"
                    >
                      {Object.entries(SEND_OPTIONS).map(([v, l]) => (
                        <option key={v} value={v}>
                          {l}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="mt-3 text-body-s text-ink">
                  Sent emails can’t be recalled. Saving approves the edited version for{" "}
                  <span className="font-mono text-data-xs">{SEND_OPTIONS[draftSendAt]}</span>. The original proposal stays on the record.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Button variant="primary" type="submit">
                    Approve edited version
                  </Button>
                  <Button onClick={() => closeMode("edit-btn")}>Discard changes</Button>
                </div>
              </form>
            )}

            {pending && mode === "rejecting" && (
              <div>
                <label htmlFor="reject-reason" className="text-label-m text-ink">
                  Reason for rejecting (optional)
                </label>
                <textarea
                  id="reject-reason"
                  rows={3}
                  value={rejectReason}
                  onChange={(e) => setRejectReason(e.target.value)}
                  className="mt-1 w-full rounded-sm border border-line-strong bg-inset p-2 text-body-m text-ink"
                />
                <p className="mt-2 text-body-s text-ink">
                  Rejecting “{subject}” means all 1,200 contacts get nothing. The agent can propose it again.
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Button onClick={confirmReject}>Reject this send</Button>
                  <Button onClick={() => closeMode("reject-btn")}>Keep reviewing</Button>
                </div>
              </div>
            )}

            {!pending && (
              <div>
                <div id="decision-line" tabIndex={-1} className="text-body-m text-ink">
                  {status === "rejected" ? (
                    <>
                      Rejected by you · <span className="font-mono text-data-s">{decidedAt}</span>.{" "}
                      {reason ? `Reason: ${reason}. ` : "No reason given. "}
                      Nothing was sent.
                    </>
                  ) : (
                    <>
                      {status === "edited" ? "Edited and approved" : "Approved"} by you ·{" "}
                      <span className="font-mono text-data-s">{decidedAt}</span>. Scheduled for{" "}
                      <span className="font-mono text-data-s">{sendLabel}</span>.
                    </>
                  )}
                </div>
                {status !== "rejected" && (
                  <>
                    <svg width="160" height="14" viewBox="0 0 160 14" aria-hidden="true" className="mt-2 text-ink-2">
                      <path
                        className="countersign-stroke"
                        pathLength={1}
                        d="M2 10 C 14 2, 20 2, 28 8 S 44 12, 56 6 S 84 3, 100 8 S 140 10, 158 5"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                      />
                    </svg>
                    <p className="mt-2 text-body-s text-ink-2">
                      Sent emails can’t be recalled. You can cancel until{" "}
                      <span className="font-mono text-data-xs">{sendLabel}</span>; after that it can’t be undone.
                    </p>
                    <div className="mt-3">
                      <Button id="cancel-approval" onClick={cancelApproval}>
                        Cancel approval
                      </Button>
                    </div>
                  </>
                )}
                {status === "rejected" && (
                  <p className="mt-2 text-body-s text-ink-3">
                    The agent’s original proposal stays in the log below.
                  </p>
                )}
              </div>
            )}

            {changed && (
              <div className="mt-3 rounded-sm border border-line-subtle bg-inset p-3">
                <Overline>Changed before running</Overline>
                <ul className="mt-2 space-y-2 text-body-s">
                  {subject !== ORIGINAL.subject && (
                    <li>
                      <span className="text-ink-3">Subject</span>
                      <div className="mt-0.5 text-ink-3 line-through">
                        <span aria-hidden="true">− </span>
                        <span className="sr-only">Before: </span>
                        {ORIGINAL.subject}
                      </div>
                      <div className="text-ink">
                        <span aria-hidden="true">+ </span>
                        <span className="sr-only">After: </span>
                        {subject}
                      </div>
                    </li>
                  )}
                  {sendAt !== ORIGINAL.sendAt && (
                    <li>
                      <span className="text-ink-3">Send time</span>
                      <div className="mt-0.5 font-mono text-data-xs text-ink-3 line-through">
                        <span aria-hidden="true">− </span>
                        <span className="sr-only">Before: </span>
                        {SEND_OPTIONS[ORIGINAL.sendAt]}
                      </div>
                      <div className="font-mono text-data-xs text-ink">
                        <span aria-hidden="true">+ </span>
                        <span className="sr-only">After: </span>
                        {SEND_OPTIONS[sendAt]}
                      </div>
                    </li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </Panel>
      </div>

      {/* Agent log */}
      <Panel aria-labelledby="log-h" className="mt-6 p-3">
        <div className="flex items-baseline justify-between">
          <h2 id="log-h" className="text-heading-4 text-ink">
            Recent agent actions
          </h2>
          <span className="text-caption text-ink-3">Newest first · {log.length} entries</span>
        </div>
        <div className="mt-2 overflow-x-auto" tabIndex={0} role="region" aria-labelledby="log-h">
          <table className="w-full border-collapse text-left text-body-s">
            <thead>
              <tr className="border-b border-line-subtle text-overline uppercase text-ink-3">
                <th scope="col" className="w-20 px-2 py-2 font-medium">Time</th>
                <th scope="col" className="px-2 py-2 font-medium">Action</th>
                <th scope="col" className="w-48 px-2 py-2 font-medium">State</th>
                <th scope="col" className="w-32 px-2 py-2 font-medium">Actor</th>
                <th scope="col" className="px-2 py-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {log.map((e) => (
                <tr
                  key={e.id}
                  className={`border-b border-line-subtle last:border-b-0 ${e.fresh ? "row-in" : ""}`}
                >
                  <td className="px-2 py-1.5 align-top font-mono text-data-xs text-ink-2">{e.time}</td>
                  <td className="px-2 py-1.5 align-top text-ink">{e.action}</td>
                  <td className="px-2 py-1.5 align-top">
                    <DecisionBadge state={e.state} />
                  </td>
                  <td className="px-2 py-1.5 align-top text-ink-2">{e.actor}</td>
                  <td className="px-2 py-1.5 align-top text-ink-2">{e.outcome}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div aria-live="polite" role="status" className="sr-only">
        {announce}
      </div>
    </div>
  );
}
