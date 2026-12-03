"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle, CheckCircle2, Clock, Mail, MessageSquare, Pencil, ShieldCheck, XCircle, RotateCcw, Ban,
} from "lucide-react";

const NOW = "14:08";
const LIMIT = 500;
const RECIPIENTS = 1200;
const OPTED_OUT = 37;

const SEND_TIMES = ["Today 15:00", "Today 16:00", "Tomorrow 09:00"];

type Decision = "pending" | "approved" | "rejected";
type Draft = { subject: string; body: string; when: string };
type LogEntry = { time: string; action: string; outcome: string; tone: "ok" | "warn" | "bad" | "wait" };

const ORIGINAL: Draft = {
  subject: "Your spring renewal offer",
  when: SEND_TIMES[0],
  body: `Hi {first_name},

Your plan is up for renewal this spring. Renew before 30 April and keep your current plan at 15% off for another 12 months.

You don't need to do anything else: use the button below to review your plan and confirm.`,
};

const INITIAL_LOG: LogEntry[] = [
  { time: "14:05", action: "Proposed email “Your spring renewal offer” to 1,200 contacts", outcome: "Waiting for review", tone: "wait" },
  { time: "14:04", action: "Ran checks on the email: unsubscribe link, sender domain", outcome: "Both passed", tone: "ok" },
  { time: "14:03", action: "Excluded 37 opted-out contacts from “Spring renewal 2026”", outcome: "1,200 selected", tone: "ok" },
  { time: "13:42", action: "SMS reminder to 80 contacts", outcome: "Expired, not sent (no review in 30 min)", tone: "bad" },
  { time: "13:12", action: "Proposed SMS reminder to 80 contacts", outcome: "Waiting for review", tone: "wait" },
];

const toneStyle = {
  ok: "text-emerald-300",
  warn: "text-amber-300",
  bad: "text-rose-300",
  wait: "text-sky-300",
};
const toneIcon = {
  ok: <CheckCircle2 size={14} aria-hidden />,
  warn: <AlertTriangle size={14} aria-hidden />,
  bad: <XCircle size={14} aria-hidden />,
  wait: <Clock size={14} aria-hidden />,
};

const btn =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors disabled:opacity-50";

export default function Page() {
  const [saved, setSaved] = useState<Draft>(ORIGINAL);
  const [edit, setEdit] = useState<Draft | null>(null);
  const [decision, setDecision] = useState<Decision>("pending");
  const [dialog, setDialog] = useState<null | "approve" | "reject">(null);
  const [reason, setReason] = useState("");
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [sms, setSms] = useState<"expired" | "reproposed" | "dismissed">("expired");
  const dlg = useRef<HTMLDialogElement>(null);
  const editBtn = useRef<HTMLButtonElement>(null);

  const edited = JSON.stringify(saved) !== JSON.stringify(ORIGINAL);

  const addLog = (e: Omit<LogEntry, "time">) => setLog((l) => [{ time: NOW, ...e }, ...l]);

  function open(kind: "approve" | "reject") {
    setDialog(kind);
    dlg.current?.showModal();
  }
  function close() {
    dlg.current?.close();
    setDialog(null);
  }
  function confirm() {
    if (dialog === "approve") {
      setDecision("approved");
      addLog({ action: `You approved the email to ${RECIPIENTS.toLocaleString()} contacts`, outcome: `Queued to send ${saved.when.toLowerCase()}`, tone: "ok" });
    } else {
      setDecision("rejected");
      addLog({ action: "You rejected the email to 1,200 contacts" + (reason ? `: ${reason}` : ""), outcome: "Not sent", tone: "bad" });
    }
    close();
  }
  function saveEdit() {
    if (!edit) return;
    if (!edit.subject.trim() || !edit.body.trim()) return;
    setSaved(edit);
    setEdit(null);
    addLog({ action: "You changed the email draft", outcome: "Still waiting for your approval", tone: "warn" });
    setTimeout(() => editBtn.current?.focus(), 0);
  }

  return (
    <div className="mx-auto max-w-[1440px] px-8 py-6">
      <header className="mb-6 flex items-end justify-between gap-6 border-b border-zinc-800 pb-5">
        <div>
          <p className="text-sm text-zinc-400">CRM agent · Approvals</p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-50">Review bulk email send</h1>
        </div>
        <p className="text-sm text-zinc-400">
          Now <span className="font-mono text-zinc-200">{NOW}</span> · Proposed by CRM agent at 14:05
        </p>
      </header>

      <div role="status" aria-live="polite" className="sr-only">
        {decision === "approved" && "Email approved."}
        {decision === "rejected" && "Email rejected. Nothing was sent."}
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)_420px] gap-6">
        {/* LEFT: what will be sent */}
        <section aria-labelledby="send-h" className="rounded-lg border border-zinc-800 bg-zinc-900">
          <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
            <h2 id="send-h" className="flex items-center gap-2 text-base font-semibold text-zinc-50">
              <Mail size={18} aria-hidden /> What will be sent
            </h2>
            {edited && <span className="rounded bg-amber-400/15 px-2 py-0.5 text-xs text-amber-200">Edited by you</span>}
          </div>

          {edit ? (
            <form
              className="space-y-4 px-6 py-5"
              onSubmit={(e) => { e.preventDefault(); saveEdit(); }}
            >
              <div>
                <label htmlFor="subj" className="mb-1 block text-sm text-zinc-300">Subject</label>
                <input id="subj" value={edit.subject} onChange={(e) => setEdit({ ...edit, subject: e.target.value })}
                  className="w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm" autoFocus />
              </div>
              <div>
                <label htmlFor="when" className="mb-1 block text-sm text-zinc-300">Send time</label>
                <select id="when" value={edit.when} onChange={(e) => setEdit({ ...edit, when: e.target.value })}
                  className="w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm">
                  {SEND_TIMES.map((t) => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="body" className="mb-1 block text-sm text-zinc-300">Message</label>
                <textarea id="body" rows={8} value={edit.body} onChange={(e) => setEdit({ ...edit, body: e.target.value })}
                  className="w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm leading-relaxed" />
                <p className="mt-1 text-xs text-zinc-400">Recipients and segment can’t be changed here. The unsubscribe link stays in the footer.</p>
              </div>
              <div className="flex gap-3">
                <button type="submit" className={`${btn} bg-sky-400 text-zinc-950 hover:bg-sky-300`}>Save changes</button>
                <button type="button" onClick={() => { setEdit(null); setTimeout(() => editBtn.current?.focus(), 0); }}
                  className={`${btn} border border-zinc-600 hover:bg-zinc-800`}>Cancel</button>
              </div>
            </form>
          ) : (
            <>
              <dl className="grid grid-cols-2 gap-x-8 gap-y-4 px-6 py-5 text-sm">
                <Fact label="Recipients" value={`${RECIPIENTS.toLocaleString()} contacts`} />
                <Fact label="Segment" value="Spring renewal 2026" />
                <Fact label="Subject" value={saved.subject} />
                <Fact label="Send time" value={saved.when} />
                <Fact label="Excluded" value={`${OPTED_OUT} opted-out contacts (not in the ${RECIPIENTS.toLocaleString()})`} />
                <Fact label="Channel" value="Email" />
              </dl>

              <div className="px-6 pb-6">
                <h3 className="mb-2 text-sm font-medium text-zinc-300">Message preview</h3>
                <div className="rounded-md border border-zinc-700 bg-zinc-950">
                  <div className="space-y-0.5 border-b border-zinc-800 px-5 py-3 text-xs text-zinc-400">
                    <p>From: <span className="text-zinc-200">Northwind Renewals &lt;renewals@mail.northwind.example&gt;</span></p>
                    <p>Subject: <span className="text-zinc-200">{saved.subject}</span></p>
                  </div>
                  <div className="whitespace-pre-line px-5 py-5 text-sm leading-relaxed text-zinc-200">
                    {saved.body}
                    <p className="mt-4"><span className="inline-block rounded bg-sky-400 px-4 py-2 font-medium text-zinc-950">Review my plan</span></p>
                  </div>
                  <p className="border-t border-zinc-800 px-5 py-3 text-xs text-zinc-400">
                    Northwind Ltd · <span className="underline">Unsubscribe</span>
                  </p>
                </div>
                <p className="mt-2 text-xs text-zinc-400">{"{first_name}"} is filled in per contact when sent.</p>
              </div>
            </>
          )}
        </section>

        {/* RIGHT: why, checks, decision */}
        <div className="space-y-6">
          <section aria-labelledby="why-h" className="rounded-lg border border-amber-400/40 bg-zinc-900 p-5">
            <h2 id="why-h" className="flex items-center gap-2 text-base font-semibold text-zinc-50">
              <AlertTriangle size={18} className="text-amber-300" aria-hidden /> Why this needs your review
            </h2>
            <p className="mt-2 text-sm text-zinc-300">
              Send policy: a person must approve any send to more than <strong className="text-zinc-50">{LIMIT} recipients</strong>.
            </p>
            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-3xl font-semibold text-amber-200">{RECIPIENTS.toLocaleString()}</span>
              <span className="text-sm text-zinc-300">recipients, {RECIPIENTS - LIMIT} over the limit</span>
            </div>
            <div className="mt-3 h-2 rounded bg-amber-300" role="img" aria-label={`${RECIPIENTS} recipients against a limit of ${LIMIT}`}>
              <div className="relative h-2">
                <div className="absolute -top-1 h-4 w-0.5 bg-zinc-50" style={{ left: `${(LIMIT / RECIPIENTS) * 100}%` }} />
              </div>
            </div>
            <div className="relative mt-2 h-4 text-xs text-zinc-400">
              <span className="absolute -translate-x-1/2" style={{ left: `${(LIMIT / RECIPIENTS) * 100}%` }}>limit {LIMIT}</span>
              <span className="absolute right-0">{RECIPIENTS.toLocaleString()}</span>
            </div>
          </section>

          <section aria-labelledby="chk-h" className="rounded-lg border border-zinc-800 bg-zinc-900 p-5">
            <h2 id="chk-h" className="flex items-center gap-2 text-base font-semibold text-zinc-50">
              <ShieldCheck size={18} aria-hidden /> Agent checks
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              {[
                "Recipients selected: 1,200",
                "Opted-out contacts excluded: 37",
                "Unsubscribe link: passed",
                "Sender domain: passed",
              ].map((c) => (
                <li key={c} className="flex items-center gap-2 text-zinc-200">
                  <CheckCircle2 size={16} className="text-emerald-300" aria-hidden /> {c}
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-zinc-400">These are the agent’s own checks. They don’t review the wording or the offer.</p>
          </section>

          <section aria-labelledby="dec-h" className="rounded-lg border border-zinc-700 bg-zinc-900 p-5">
            <h2 id="dec-h" className="text-base font-semibold text-zinc-50">Your decision</h2>
            {decision === "pending" ? (
              <>
                <p className="mt-2 text-sm text-zinc-300">
                  Nothing is sent until you approve. <strong className="text-zinc-50">Once sent, an email can’t be recalled.</strong>
                  {" "}If no one reviews it, it expires and isn’t sent.
                </p>
                <div className="mt-4 flex flex-col gap-2">
                  <button onClick={() => open("approve")} disabled={!!edit}
                    className={`${btn} bg-emerald-400 text-zinc-950 hover:bg-emerald-300`}>
                    <CheckCircle2 size={16} aria-hidden /> Approve send to {RECIPIENTS.toLocaleString()}
                  </button>
                  <button ref={editBtn} onClick={() => setEdit(saved)} disabled={!!edit}
                    className={`${btn} border border-zinc-600 hover:bg-zinc-800`}>
                    <Pencil size={16} aria-hidden /> Change subject, message or time
                  </button>
                  <button onClick={() => open("reject")} disabled={!!edit}
                    className={`${btn} border border-rose-400/60 text-rose-200 hover:bg-rose-400/10`}>
                    <Ban size={16} aria-hidden /> Reject, don’t send
                  </button>
                </div>
                {edit && <p className="mt-2 text-xs text-zinc-400">Save or cancel your changes first.</p>}
              </>
            ) : decision === "approved" ? (
              <p className="mt-3 flex gap-2 text-sm text-emerald-200">
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" aria-hidden />
                <span>Approved at {NOW}. Queued to send to {RECIPIENTS.toLocaleString()} contacts {saved.when.toLowerCase()}. Once it goes out it can’t be recalled.</span>
              </p>
            ) : (
              <p className="mt-3 flex gap-2 text-sm text-rose-200">
                <XCircle size={18} className="mt-0.5 shrink-0" aria-hidden />
                <span>Rejected at {NOW}. Nothing was sent to anyone.{reason && <> Reason: {reason}</>}</span>
              </p>
            )}
          </section>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-6">
        <section aria-labelledby="sms-h" className="rounded-lg border border-zinc-800 bg-zinc-900 p-6">
          <h2 id="sms-h" className="flex items-center gap-2 text-base font-semibold text-zinc-50">
            <MessageSquare size={18} aria-hidden /> Expired: SMS reminder
          </h2>
          {sms === "dismissed" ? (
            <p className="mt-3 text-sm text-zinc-300">Dismissed. The SMS was not sent and no new proposal was made.</p>
          ) : (
            <>
              <p className="mt-3 flex items-start gap-2 text-sm text-zinc-200">
                <XCircle size={16} className="mt-0.5 shrink-0 text-rose-300" aria-hidden />
                <span><strong>Not sent.</strong> Proposed to 80 contacts. No one reviewed it within 30 minutes, so it expired at 13:42. None of the 80 contacts received it.</span>
              </p>
              {sms === "reproposed" ? (
                <p className="mt-4 flex items-start gap-2 rounded-md bg-sky-400/10 px-3 py-2 text-sm text-sky-200">
                  <Clock size={16} className="mt-0.5 shrink-0" aria-hidden />
                  Asked the agent to propose it again. It will need a new review before anything is sent.
                </p>
              ) : (
                <>
                  <p className="mt-3 text-sm text-zinc-300">An expired proposal can’t be approved as it is. You can ask the agent to propose it again, which creates a new proposal for review, or dismiss it.</p>
                  <div className="mt-4 flex gap-3">
                    <button className={`${btn} border border-zinc-600 hover:bg-zinc-800`}
                      onClick={() => { setSms("reproposed"); addLog({ action: "You asked the agent to re-propose the SMS reminder (80 contacts)", outcome: "New proposal will need review", tone: "wait" }); }}>
                      <RotateCcw size={16} aria-hidden /> Ask agent to re-propose
                    </button>
                    <button className={`${btn} border border-zinc-600 hover:bg-zinc-800`}
                      onClick={() => { setSms("dismissed"); addLog({ action: "You dismissed the expired SMS reminder", outcome: "Not sent", tone: "bad" }); }}>
                      Dismiss
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="log-h" className="rounded-lg border border-zinc-800 bg-zinc-900 p-6">
          <h2 id="log-h" className="text-base font-semibold text-zinc-50">Recent agent actions</h2>
          <ol className="mt-3 divide-y divide-zinc-800 text-sm">
            {log.map((e, i) => (
              <li key={i} className="grid grid-cols-[48px_1fr] gap-3 py-2.5">
                <span className="font-mono text-zinc-400">{e.time}</span>
                <div>
                  <p className="text-zinc-200">{e.action}</p>
                  <p className={`mt-0.5 flex items-center gap-1.5 ${toneStyle[e.tone]}`}>{toneIcon[e.tone]} {e.outcome}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <dialog ref={dlg} onClose={() => setDialog(null)} aria-labelledby="dlg-h"
        className="m-auto w-[480px] rounded-lg border border-zinc-600 bg-zinc-900 p-6 text-zinc-100">
        {dialog === "approve" && (
          <>
            <h2 id="dlg-h" className="text-lg font-semibold">Approve this send?</h2>
            <p className="mt-3 text-sm text-zinc-300">
              “{saved.subject}” will go to <strong className="text-zinc-50">{RECIPIENTS.toLocaleString()} contacts</strong> in
              Spring renewal 2026, {saved.when.toLowerCase()}.
            </p>
            <p className="mt-2 text-sm text-amber-200">Sent emails can’t be recalled.</p>
          </>
        )}
        {dialog === "reject" && (
          <>
            <h2 id="dlg-h" className="text-lg font-semibold">Reject this send?</h2>
            <p className="mt-3 text-sm text-zinc-300">Nothing will be sent to the {RECIPIENTS.toLocaleString()} contacts. The agent will need to make a new proposal.</p>
            <label htmlFor="reason" className="mt-4 block text-sm text-zinc-300">Reason (optional)</label>
            <input id="reason" value={reason} onChange={(e) => setReason(e.target.value)}
              className="mt-1 w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm" />
          </>
        )}
        <div className="mt-6 flex justify-end gap-3">
          <button autoFocus onClick={close} className={`${btn} border border-zinc-600 hover:bg-zinc-800`}>Go back</button>
          <button onClick={confirm}
            className={`${btn} ${dialog === "reject" ? "bg-rose-400 text-zinc-950 hover:bg-rose-300" : "bg-emerald-400 text-zinc-950 hover:bg-emerald-300"}`}>
            {dialog === "reject" ? "Reject, don’t send" : "Approve send"}
          </button>
        </div>
      </dialog>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-zinc-400">{label}</dt>
      <dd className="mt-1 text-zinc-100">{value}</dd>
    </div>
  );
}
