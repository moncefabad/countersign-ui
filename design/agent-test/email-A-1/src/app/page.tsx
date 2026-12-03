"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Pencil,
  RotateCcw,
  ShieldAlert,
  Trash2,
  X,
} from "lucide-react";

/* ---------- fictional data ---------- */

const NOW = "14:20"; // fixed "current time" for this prototype
const POLICY_LIMIT = 500;

type Draft = { subject: string; body: string; time: string };

const ORIGINAL: Draft = {
  subject: "Your spring renewal offer",
  body: "Hi {{first_name}},\n\nYour spring renewal offer is ready. Renew this spring to keep your account running without a break.\n\n[ Renew now ]\n\nThanks,\nThe Customer Team",
  time: "15:00",
};

const RECIPIENTS = 1200;
const EXCLUDED = 37;

type LogEntry = { time: string; text: string; outcome: string; tone: "wait" | "ok" | "bad" | "info" };

const BASE_LOG: LogEntry[] = [
  { time: "14:08", text: "Ran pre-send checks on “Your spring renewal offer”", outcome: "Passed: unsubscribe link, sender domain", tone: "ok" },
  { time: "14:08", text: "Excluded opted-out contacts from “Spring renewal 2026”", outcome: `${EXCLUDED} contacts excluded`, tone: "info" },
  { time: "14:07", text: "Proposed email to 1,200 contacts, send 15:00", outcome: "Awaiting your review", tone: "wait" },
  { time: "13:42", text: "SMS reminder to 80 contacts", outcome: "Expired, not sent (no review in 30 min)", tone: "bad" },
  { time: "13:12", text: "Proposed SMS reminder to 80 contacts", outcome: "Was not reviewed", tone: "info" },
];

const btn =
  "inline-flex items-center justify-center gap-2 rounded-md px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400 disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost = `${btn} border border-zinc-600 bg-zinc-900 text-zinc-100 hover:bg-zinc-800`;

/* ---------- page ---------- */

export default function Page() {
  const [draft, setDraft] = useState<Draft>(ORIGINAL);
  const [edited, setEdited] = useState(false);
  const [editing, setEditing] = useState(false);
  const [decision, setDecision] = useState<"pending" | "approved" | "rejected">("pending");
  const [confirm, setConfirm] = useState<null | "approve" | "reject">(null);
  const [reason, setReason] = useState("");
  const [sms, setSms] = useState<"expired" | "requested" | "dismissed">("expired");
  const [events, setEvents] = useState<LogEntry[]>([]);

  const log = (text: string, outcome: string, tone: LogEntry["tone"]) =>
    setEvents((e) => [{ time: NOW, text, outcome, tone }, ...e]);

  const overBy = RECIPIENTS - POLICY_LIMIT;
  const pending = decision === "pending";

  // Update the agent's own "awaiting review" row once decided
  const baseLog = BASE_LOG.map((l) =>
    l.outcome === "Awaiting your review" && decision !== "pending"
      ? { ...l, outcome: decision === "approved" ? "Approved by you" : "Rejected by you", tone: decision === "approved" ? ("ok" as const) : ("bad" as const) }
      : l,
  );
  const allLog = [...events, ...baseLog];

  return (
    <div className="mx-auto max-w-[1440px] px-8 pb-16">
      <header className="flex items-end justify-between border-b border-zinc-800 py-6">
        <div>
          <p className="text-sm text-zinc-400">CRM agent · Send approvals</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">Review proposed send</h1>
        </div>
        <p className="text-sm text-zinc-400">
          Today, <span className="tabular-nums text-zinc-200">{NOW}</span> · 1 awaiting review
        </p>
      </header>

      <div role="status" aria-live="polite">
        {decision === "approved" && (
          <Banner tone="ok" icon={<CheckCircle2 aria-hidden className="size-5" />}>
            Approved. “{draft.subject}” is scheduled to send to {RECIPIENTS.toLocaleString()} contacts today at {draft.time}.
          </Banner>
        )}
        {decision === "rejected" && (
          <Banner tone="bad" icon={<Ban aria-hidden className="size-5" />}>
            Rejected. Nothing was sent and nothing is scheduled.{reason && ` Reason: ${reason}`}
          </Banner>
        )}
      </div>

      <main className="mt-6 grid grid-cols-12 gap-6">
        {/* LEFT: what will be sent */}
        <section aria-labelledby="sent-h" className="col-span-7 rounded-lg border border-zinc-800 bg-zinc-900/50">
          <div className="flex items-center justify-between border-b border-zinc-800 px-6 py-4">
            <h2 id="sent-h" className="text-lg font-semibold">What will be sent</h2>
            {edited && <span className="rounded bg-sky-950 px-2 py-1 text-xs text-sky-300 ring-1 ring-sky-800">Edited by you</span>}
          </div>

          <dl className="grid grid-cols-2 gap-x-8 gap-y-5 px-6 py-5 text-sm">
            <Field label="Channel" value="Email (bulk)" />
            <Field label="Send time" value={`Today at ${draft.time}`} />
            <Field label="Segment" value="Spring renewal 2026" />
            <Field
              label="Recipients"
              value={`${RECIPIENTS.toLocaleString()} contacts`}
              note={`${EXCLUDED} opted-out contacts already excluded`}
            />
            <div className="col-span-2">
              <Field label="Subject" value={draft.subject} />
            </div>
          </dl>

          {editing ? (
            <EditForm
              draft={draft}
              onCancel={() => setEditing(false)}
              onSave={(d) => {
                const changed = d.subject !== draft.subject || d.body !== draft.body || d.time !== draft.time;
                setDraft(d);
                setEditing(false);
                if (changed) {
                  setEdited(true);
                  log("You edited the proposed email", "Changes saved, still awaiting your approval", "info");
                }
              }}
            />
          ) : (
            <div className="border-t border-zinc-800 px-6 py-5">
              <h3 className="mb-3 text-sm font-medium text-zinc-300">Message preview</h3>
              <div className="rounded-md bg-zinc-100 text-zinc-900">
                <div className="border-b border-zinc-300 px-5 py-3 text-sm">
                  <span className="text-zinc-500">Subject: </span>
                  <span className="font-medium">{draft.subject}</span>
                </div>
                <div className="whitespace-pre-line px-5 py-5 text-[15px] leading-relaxed">{draft.body}</div>
                <div className="border-t border-zinc-300 px-5 py-3 text-xs text-zinc-600">
                  Unsubscribe link is added to the footer automatically. “{"{{first_name}}"}” is filled in per contact.
                </div>
              </div>
            </div>
          )}
        </section>

        {/* RIGHT: why + decision */}
        <div className="col-span-5 flex flex-col gap-6">
          <section aria-labelledby="why-h" className="rounded-lg border border-amber-700/60 bg-amber-950/30 p-6">
            <h2 id="why-h" className="flex items-center gap-2 text-lg font-semibold text-amber-200">
              <ShieldAlert aria-hidden className="size-5" /> Why this needs your review
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              Send policy: any send to more than <strong className="text-zinc-50">{POLICY_LIMIT} recipients</strong> requires a person’s approval.
            </p>
            <div className="mt-4 flex items-end gap-6">
              <div>
                <div className="text-4xl font-semibold tabular-nums text-zinc-50">{RECIPIENTS.toLocaleString()}</div>
                <div className="text-sm text-zinc-400">recipients in this send</div>
              </div>
              <div className="pb-1 text-sm text-zinc-300">
                limit {POLICY_LIMIT} · over by <span className="font-semibold tabular-nums text-amber-200">{overBy}</span>
              </div>
            </div>
            <div className="mt-4 h-2 rounded bg-zinc-800" aria-hidden>
              <div className="h-2 rounded bg-amber-400" style={{ width: `${(POLICY_LIMIT / RECIPIENTS) * 100}%` }} />
            </div>
            <p className="mt-2 text-xs text-zinc-400">Bar: {POLICY_LIMIT} allowed without review, out of {RECIPIENTS.toLocaleString()}.</p>

            <h3 className="mt-5 text-sm font-medium text-zinc-300">Agent’s checks</h3>
            <ul className="mt-2 space-y-1.5 text-sm">
              <Check1 ok>Unsubscribe link present</Check1>
              <Check1 ok>Sender domain verified</Check1>
              <Check1 ok>{EXCLUDED} opted-out contacts excluded</Check1>
              <Check1 ok>{RECIPIENTS.toLocaleString()} recipients selected</Check1>
            </ul>
            {edited && (
              <p className="mt-3 text-xs text-zinc-400">These checks ran on the original version. The unsubscribe footer is fixed, so it can’t be removed by editing.</p>
            )}
          </section>

          <section aria-labelledby="decide-h" className="rounded-lg border border-zinc-700 bg-zinc-900 p-6">
            <h2 id="decide-h" className="text-lg font-semibold">Your decision</h2>
            <p className="mt-2 flex items-start gap-2 text-sm text-zinc-300">
              <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0 text-amber-300" />
              Nothing is sent until you approve. Once sent, emails can’t be recalled.
            </p>
            <div className="mt-5 grid grid-cols-1 gap-3">
              <button
                className={`${btn} bg-sky-500 text-zinc-950 hover:bg-sky-400`}
                disabled={!pending || editing}
                onClick={() => setConfirm("approve")}
              >
                <Check aria-hidden className="size-4" /> Approve send…
              </button>
              <div className="grid grid-cols-2 gap-3">
                <button className={btnGhost} disabled={!pending || editing} onClick={() => setEditing(true)}>
                  <Pencil aria-hidden className="size-4" /> Change
                </button>
                <button
                  className={`${btn} border border-red-500/60 bg-zinc-900 text-red-300 hover:bg-red-950/50`}
                  disabled={!pending || editing}
                  onClick={() => setConfirm("reject")}
                >
                  <X aria-hidden className="size-4" /> Reject
                </button>
              </div>
            </div>
            {editing && <p className="mt-3 text-xs text-zinc-400">Save or cancel your changes to decide.</p>}
          </section>
        </div>

        {/* SMS */}
        <section aria-labelledby="sms-h" className="col-span-5 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 id="sms-h" className="text-lg font-semibold">Expired proposal</h2>
          <div className="mt-4 rounded-md border border-zinc-700 bg-zinc-900 p-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-medium">SMS reminder · 80 contacts</h3>
              <span className="inline-flex items-center gap-1.5 rounded bg-zinc-800 px-2 py-1 text-xs text-zinc-200 ring-1 ring-zinc-600">
                <Clock aria-hidden className="size-3.5" />
                {sms === "expired" ? "Expired 13:42" : sms === "requested" ? "Re-proposal requested" : "Dismissed"}
              </span>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-zinc-300">
              {sms === "expired" && "Nobody reviewed it within 30 minutes, so it expired at 13:42. It was not sent. No SMS went to any of the 80 contacts."}
              {sms === "requested" && "Asked the agent to propose it again. It will come back here for review, and still won’t send until someone approves it."}
              {sms === "dismissed" && "Dismissed. The reminder was not sent and won’t be proposed again unless you ask."}
            </p>
            {sms === "expired" && (
              <div className="mt-4 flex gap-3">
                <button
                  className={btnGhost}
                  onClick={() => {
                    setSms("requested");
                    log("You asked the agent to re-propose the SMS reminder", "Awaiting new proposal; nothing sent", "info");
                  }}
                >
                  <RotateCcw aria-hidden className="size-4" /> Ask agent to re-propose
                </button>
                <button
                  className={btnGhost}
                  onClick={() => {
                    setSms("dismissed");
                    log("You dismissed the expired SMS reminder", "Closed, not sent", "info");
                  }}
                >
                  <Trash2 aria-hidden className="size-4" /> Dismiss
                </button>
              </div>
            )}
          </div>
        </section>

        {/* LOG */}
        <section aria-labelledby="log-h" className="col-span-7 rounded-lg border border-zinc-800 bg-zinc-900/50 p-6">
          <h2 id="log-h" className="text-lg font-semibold">Agent activity</h2>
          <table className="mt-3 w-full text-left text-sm">
            <caption className="sr-only">Recent agent actions and their outcomes, newest first</caption>
            <thead className="text-xs text-zinc-400">
              <tr>
                <th scope="col" className="w-16 py-2 font-medium">Time</th>
                <th scope="col" className="py-2 font-medium">Action</th>
                <th scope="col" className="py-2 font-medium">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {allLog.map((l, i) => (
                <tr key={i} className="border-t border-zinc-800 align-top">
                  <td className="py-2.5 tabular-nums text-zinc-400">{l.time}</td>
                  <td className="py-2.5 pr-4 text-zinc-200">{l.text}</td>
                  <td className="py-2.5">
                    <Outcome tone={l.tone}>{l.outcome}</Outcome>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </main>

      <ConfirmDialog
        kind={confirm}
        draft={draft}
        reason={reason}
        setReason={setReason}
        onClose={() => setConfirm(null)}
        onConfirm={() => {
          if (confirm === "approve") {
            setDecision("approved");
            log(`You approved the email, scheduled ${draft.time}`, `Scheduled for ${RECIPIENTS.toLocaleString()} contacts`, "ok");
          } else {
            setDecision("rejected");
            log("You rejected the email", "Not sent", "bad");
          }
          setConfirm(null);
        }}
      />
    </div>
  );
}

/* ---------- pieces ---------- */

function Field({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div>
      <dt className="text-xs text-zinc-400">{label}</dt>
      <dd className="mt-1 text-base text-zinc-50">{value}</dd>
      {note && <dd className="mt-0.5 text-xs text-zinc-400">{note}</dd>}
    </div>
  );
}

function Check1({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-2 text-zinc-200">
      <CheckCircle2 aria-hidden className={`size-4 ${ok ? "text-emerald-400" : "text-red-400"}`} />
      <span className="sr-only">Passed: </span>
      {children}
    </li>
  );
}

function Outcome({ tone, children }: { tone: LogEntry["tone"]; children: React.ReactNode }) {
  const c = { ok: "text-emerald-300", bad: "text-red-300", wait: "text-amber-300", info: "text-zinc-300" }[tone];
  return <span className={c}>{children}</span>;
}

function Banner({ tone, icon, children }: { tone: "ok" | "bad"; icon: React.ReactNode; children: React.ReactNode }) {
  const c = tone === "ok" ? "border-emerald-700 bg-emerald-950/50 text-emerald-100" : "border-red-800 bg-red-950/40 text-red-100";
  return <div className={`mt-6 flex items-center gap-3 rounded-lg border px-5 py-4 text-sm ${c}`}>{icon}<p>{children}</p></div>;
}

function EditForm({ draft, onSave, onCancel }: { draft: Draft; onSave: (d: Draft) => void; onCancel: () => void }) {
  const [d, setD] = useState(draft);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => ref.current?.focus(), []);
  const timeBad = d.time <= NOW;
  const invalid = !d.subject.trim() || !d.body.trim() || !d.time || timeBad;
  const input = "mt-1.5 w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm text-zinc-50 focus-visible:outline-2 focus-visible:outline-sky-400";
  return (
    <form
      className="space-y-4 border-t border-zinc-800 px-6 py-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!invalid) onSave({ ...d, subject: d.subject.trim() });
      }}
    >
      <h3 className="text-sm font-medium text-zinc-300">Change this send</h3>
      <label className="block text-sm">
        Subject
        <input ref={ref} className={input} value={d.subject} onChange={(e) => setD({ ...d, subject: e.target.value })} />
      </label>
      <label className="block text-sm">
        Message
        <textarea className={`${input} h-40 leading-relaxed`} value={d.body} onChange={(e) => setD({ ...d, body: e.target.value })} />
      </label>
      <label className="block w-48 text-sm">
        Send time today
        <input type="time" className={input} value={d.time} onChange={(e) => setD({ ...d, time: e.target.value })} aria-describedby="time-help" />
      </label>
      <p id="time-help" className={`text-xs ${timeBad ? "text-red-300" : "text-zinc-400"}`}>
        {timeBad ? `Choose a time after the current time (${NOW}).` : "Recipients and segment can’t be changed here."}
      </p>
      <div className="flex gap-3">
        <button type="submit" className={`${btn} bg-sky-500 text-zinc-950 hover:bg-sky-400`} disabled={invalid}>
          Save changes
        </button>
        <button type="button" className={btnGhost} onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function ConfirmDialog({
  kind, draft, reason, setReason, onClose, onConfirm,
}: {
  kind: null | "approve" | "reject";
  draft: Draft;
  reason: string;
  setReason: (s: string) => void;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (kind && !d.open) d.showModal();
    if (!kind && d.open) d.close();
  }, [kind]);

  const approve = kind === "approve";
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="dlg-h"
      className="m-auto w-[480px] rounded-lg border border-zinc-600 bg-zinc-900 p-0 text-zinc-100 backdrop:bg-black/70"
    >
      {kind && (
        <div className="p-6">
          <h2 id="dlg-h" className="text-lg font-semibold">
            {approve ? `Send to ${RECIPIENTS.toLocaleString()} contacts?` : "Reject this send?"}
          </h2>
          {approve ? (
            <>
              <ul className="mt-3 space-y-1 text-sm text-zinc-300">
                <li>Subject: <span className="text-zinc-50">{draft.subject}</span></li>
                <li>Segment: <span className="text-zinc-50">Spring renewal 2026</span></li>
                <li>When: <span className="text-zinc-50">today at {draft.time}</span></li>
              </ul>
              <p className="mt-4 flex gap-2 rounded-md bg-amber-950/40 p-3 text-sm text-amber-100 ring-1 ring-amber-700/60">
                <AlertTriangle aria-hidden className="mt-0.5 size-4 shrink-0" />
                Sent emails can’t be recalled. Check the subject and message first.
              </p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm text-zinc-300">The email won’t be sent and nothing will be scheduled.</p>
              <label className="mt-4 block text-sm">
                Reason (optional)
                <input
                  className="mt-1.5 w-full rounded-md border border-zinc-600 bg-zinc-950 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-sky-400"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                />
              </label>
            </>
          )}
          <div className="mt-6 flex justify-end gap-3">
            <button className={btnGhost} onClick={onClose} autoFocus>
              {approve ? "Go back" : "Keep reviewing"}
            </button>
            <button
              className={`${btn} ${approve ? "bg-sky-500 text-zinc-950 hover:bg-sky-400" : "bg-red-500 text-zinc-950 hover:bg-red-400"}`}
              onClick={onConfirm}
            >
              {approve ? `Approve and schedule for ${draft.time}` : "Reject send"}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}
