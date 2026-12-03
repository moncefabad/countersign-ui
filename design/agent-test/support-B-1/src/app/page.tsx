"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { buildTickets, ORIGINAL_REPLY, QUEUE, type Ticket } from "./data";
import { Button, Card, DecisionBadge, Glyph, R_META, ROLE_FG, Tag, type DState, type RState } from "./ui";

type Phase = "review" | "editing" | "rejecting" | "sending" | "sent" | "rejected";
type Retry = "idle" | "running" | "done";
type Tab = "all" | "passed" | "attention";

type LogEntry = {
  key: number;
  time: string;
  actor: string;
  state: DState;
  text: string;
  human?: boolean;
  qualifier?: string;
  fresh?: boolean;
};

const fmt = (sec: number) => {
  const t = 10 * 3600 + 20 * 60 + sec;
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(Math.floor(t / 3600))}:${p(Math.floor((t % 3600) / 60))}:${p(t % 60)}`;
};

const INITIAL_LOG: LogEntry[] = [
  {
    key: 4,
    time: "10:20:00",
    actor: "Review queue",
    state: "needs-review",
    text: "Waiting for a support lead. No reply sent and no ticket changed.",
  },
  {
    key: 3,
    time: "Not logged",
    actor: "Support copilot",
    state: "proposed",
    text: `Proposed: send "${ORIGINAL_REPLY}" to 40 tickets in "${QUEUE}" and mark each solved. Proposal includes the 2 unchecked tickets.`,
  },
  {
    key: 2,
    time: "10:18",
    actor: "Support copilot",
    state: "unavailable",
    text: "CRM lookup for T-5512 (ACC-20417) and T-5530 (ACC-20982) timed out after 5 s. No VIP status returned. Nothing ran.",
  },
  {
    key: 1,
    time: "10:18",
    actor: "VIP policy check",
    state: "approved",
    text: "38 of 40 accounts looked up in the CRM. 38 are not VIP; 0 are VIP.",
  },
];

export default function Page() {
  const [tickets, setTickets] = useState<Ticket[]>(() => buildTickets());
  const [phase, setPhase] = useState<Phase>("review");
  const [edited, setEdited] = useState(false);
  const [retry, setRetry] = useState<Retry>("idle");
  const [reply, setReply] = useState(ORIGINAL_REPLY);
  const [reason, setReason] = useState("");
  const [log, setLog] = useState<LogEntry[]>(INITIAL_LOG);
  const [count, setCount] = useState(3);
  const [tab, setTab] = useState<Tab>("all");
  const [sec, setSec] = useState(0);
  const [announce, setAnnounce] = useState("");
  const [rawOpen, setRawOpen] = useState(false);
  const [signedAt, setSignedAt] = useState("");
  const [sentAt, setSentAt] = useState("");

  const secRef = useRef(0);
  const keyRef = useRef(10);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const decisionRef = useRef<HTMLParagraphElement>(null);
  const editRef = useRef<HTMLHeadingElement>(null);
  const reviewRef = useRef<HTMLElement>(null);
  const rejectRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const t = setInterval(() => {
      secRef.current += 1;
      setSec(secRef.current);
    }, 1000);
    return () => clearInterval(t);
  }, []);

  const addLog = useCallback((e: Omit<LogEntry, "key" | "time" | "fresh">) => {
    setLog((l) => [{ ...e, key: keyRef.current++, time: fmt(secRef.current), fresh: true }, ...l]);
  }, []);

  const sendSet = useMemo(() => (edited ? tickets.filter((t) => t.vip === "no") : tickets), [edited, tickets]);
  const sendIds = useMemo(() => new Set(sendSet.map((t) => t.id)), [sendSet]);
  const unknown = tickets.filter((t) => t.vip === "unknown");
  const vipFound = tickets.filter((t) => t.vip === "yes");
  const notVip = tickets.filter((t) => t.vip === "no");
  const checked = tickets.length - unknown.length;
  const leftOut = tickets.filter((t) => !sendIds.has(t.id));
  const n = sendSet.length;
  const replyChanged = reply.trim() !== ORIGINAL_REPLY;
  const unknownNames = unknown.map((t) => t.id).join(" and ");

  // Focus moves after actions (Approve → Cancel, Reject → decision line, Edit → edit heading)
  useEffect(() => {
    if (phase === "sending") cancelRef.current?.focus();
    if (phase === "rejected" || phase === "sent") decisionRef.current?.focus();
    if (phase === "editing") editRef.current?.focus();
    if (phase === "rejecting") rejectRef.current?.focus();
  }, [phase]);

  // Countdown, then the action runs
  useEffect(() => {
    if (phase !== "sending") return;
    if (count <= 0) {
      const at = fmt(secRef.current);
      setSentAt(at);
      setPhase("sent");
      addLog({
        actor: "Support copilot",
        state: "executed",
        text: `Sent "${reply.trim()}" to ${n} tickets and marked ${n} solved.${leftOut.length ? ` ${leftOut.length} tickets left open: ${leftOut.map((t) => t.id).join(", ")}.` : ""}`,
      });
      setAnnounce(`Executed. ${n} replies sent and ${n} tickets marked solved.`);
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, count, addLog, reply, n, leftOut]);

  function startEdit() {
    setEdited(true);
    setPhase("editing");
    addLog({ actor: "Support lead", state: "needs-review", text: "Opened Edit before running.", human: true });
  }
  function discardEdit() {
    setEdited(false);
    setReply(ORIGINAL_REPLY);
    setPhase("review");
    addLog({ actor: "Support lead", state: "needs-review", text: "Discarded edits. Proposal is back to all 40 tickets, unchanged.", human: true });
    setTimeout(() => reviewRef.current?.querySelector<HTMLButtonElement>("[data-edit]")?.focus(), 0);
  }
  function runRetry() {
    setRetry("running");
    setAnnounce("Retrying the CRM check for the unchecked tickets.");
    addLog({ actor: "Support copilot", state: "proposed", text: `Retrying CRM lookup for ${unknownNames}.` });
    setTimeout(() => {
      // Simulated retry result, so both outcomes are visible in the prototype.
      setTickets((ts) =>
        ts.map((t) =>
          t.vip !== "unknown" ? t : { ...t, vip: t.id === "T-5530" ? "yes" : "no", checkedAt: fmt(secRef.current).slice(0, 5) },
        ),
      );
      setRetry("done");
      addLog({ actor: "VIP policy check", state: "approved", text: "T-5512 (ACC-20417): not VIP. Passed. Joins the action.", qualifier: "Simulated" });
      addLog({ actor: "VIP policy check", state: "held", text: "T-5530 (ACC-20982): VIP. No canned reply and no bulk close. Stays open for a reply written by a person.", qualifier: "Simulated" });
      setAnnounce("Retry finished. T-5512 is not VIP and joins the action. T-5530 is VIP and stays open for a person.");
    }, 1400);
  }
  function approveEdited() {
    setSignedAt(fmt(secRef.current));
    setCount(3);
    setPhase("sending");
    addLog({
      actor: "Support lead",
      state: "edited",
      human: true,
      text: `Edited and approved: tickets 40 → ${n}${replyChanged ? `; reply text changed to "${reply.trim()}"` : "; reply text unchanged"}. ${leftOut.length} left open.`,
    });
  }
  function cancelSend() {
    setPhase("editing");
    addLog({ actor: "Support lead", state: "needs-review", human: true, text: "Cancelled before it ran. Nothing sent." });
  }
  function reject() {
    setPhase("rejected");
    addLog({
      actor: "Support lead",
      state: "rejected",
      human: true,
      text: `Rejected the bulk action. Nothing sent; all 40 tickets stay open.${reason.trim() ? ` Reason: ${reason.trim()}` : " No reason given."}`,
    });
    setAnnounce("Rejected. Nothing was sent.");
  }
  function reset() {
    setTickets(buildTickets());
    setPhase("review");
    setEdited(false);
    setRetry("idle");
    setReply(ORIGINAL_REPLY);
    setReason("");
    setLog(INITIAL_LOG);
    setCount(3);
    setAnnounce("Demo reset.");
  }

  const runState: RState =
    phase === "sent" ? (unknown.length > 0 ? "completed-errors" : "completed") : phase === "rejected" ? "cancelled" : "waiting";
  const runSummary =
    phase === "sent"
      ? unknown.length > 0
        ? `${unknown.length} tickets had no VIP check because the CRM lookup timed out. ${n} replies sent.`
        : `${n} replies sent and ${n} tickets marked solved.`
      : phase === "rejected"
        ? "Nothing was sent. All 40 tickets stay open."
        : phase === "sending"
          ? `Runs in ${count} s. You can cancel until it runs.`
          : `Support copilot proposes replying to and solving ${edited ? n : 40} tickets in "${QUEUE}". Nothing sent yet.`;

  function ticketResult(t: Ticket): { text: string; tone: string } {
    const inSet = sendIds.has(t.id);
    if (phase === "sent") return inSet ? { text: "Solved · reply sent", tone: "text-status-positive-fg" } : leftText(t);
    if (phase === "rejected") return { text: "Open · nothing sent", tone: "text-text-secondary" };
    if (inSet) return { text: "Send reply, then solve", tone: "text-text-primary" };
    return leftText(t);
  }
  function leftText(t: Ticket) {
    return t.vip === "yes"
      ? { text: "Stays open · needs a written reply", tone: "text-status-attention-fg" }
      : { text: "Stays open · not checked", tone: "text-status-unavailable-fg" };
  }

  const shown = tickets
    .filter((t) => (tab === "all" ? true : tab === "passed" ? t.vip === "no" : t.vip !== "no"))
    .sort((a, b) => Number(a.vip === "no") - Number(b.vip === "no"));

  const attentionCount = unknown.length + vipFound.length;

  return (
    <main className="mx-auto min-h-screen max-w-360 px-10 py-6">
      <div aria-live="polite" role="status" className="sr-only">{announce}</div>

      <header className="flex items-end justify-between gap-6">
        <div>
          <p className="text-overline uppercase text-text-tertiary">Support copilot · bulk action review</p>
          <h1 className="mt-1 text-heading-2 text-text-primary">Close 40 tickets in “{QUEUE}”</h1>
        </div>
        <dl className="flex items-center gap-6 text-body-s text-text-secondary">
          <div className="flex items-center gap-2">
            <dt>Now</dt>
            <dd className="font-mono text-data-s text-text-primary">{fmt(sec).slice(0, 5)}</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt>CRM checked</dt>
            <dd className="font-mono text-data-s text-text-primary">10:18 · {Math.max(2, 2 + Math.floor(sec / 60))} min ago</dd>
          </div>
          <div className="flex items-center gap-2">
            <dt>Data</dt>
            <dd><Tag>Fictional</Tag></dd>
          </div>
        </dl>
      </header>

      {/* Run status banner */}
      <div
        className={`mt-5 flex items-center justify-between gap-4 rounded-md bg-surface-raised px-3 py-2 inset-ring inset-ring-border-default ${phase === "sent" && unknown.length ? "inset-ring-status-fault-border" : ""}`}
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className={`flex items-center gap-1.5 text-label-m ${ROLE_FG[R_META[runState].role]}`}>
            <Glyph kind={runState} />
            <span>{R_META[runState].label}</span>
          </span>
          <span className="truncate text-body-s text-text-secondary">{runSummary}</span>
        </div>
        {(phase === "review" || phase === "editing" || phase === "rejecting") && (
          <Button onClick={() => (phase === "review" ? startEdit() : reviewRef.current?.focus())}>
            {phase === "review" ? "Edit before running" : "Go to review"}
          </Button>
        )}
        {(phase === "sent" || phase === "rejected") && <Button variant="ghost" onClick={reset}>Reset demo</Button>}
      </div>

      <div className="mt-6 flex flex-wrap items-start gap-6">
        {/* ---------- main column ---------- */}
        <div className="flex min-w-0 flex-1 basis-120 flex-col gap-6">
          <Card
            title="What will happen"
            aside={edited ? <DecisionBadge state="edited" label="Edited · not yet approved" /> : <DecisionBadge state="proposed" />}
          >
            <dl className="grid grid-cols-4 gap-3">
              <Tile label="Tickets" value={String(edited ? n : 40)} note={edited ? `Edited from 40` : `open in “${QUEUE}”`} />
              <Tile label="Replies sent" value={String(edited ? n : 40)} note="Same text to each customer" />
              <Tile label="Marked solved" value={String(edited ? n : 40)} note="Each ticket, after its reply" />
              <Tile label="Left open" value={String(edited ? leftOut.length : 0)} note={edited ? leftOut.map((t) => t.id).join(", ") || "None" : "Proposal leaves none"} />
            </dl>
            <div className="mt-3">
              <p className="text-label-m text-text-secondary" id="reply-label">Canned reply, sent as written</p>
              <blockquote
                aria-labelledby="reply-label"
                className="mt-1.5 rounded-sm bg-surface-inset px-3 py-2 font-mono text-code-m text-text-primary inset-ring inset-ring-border-subtle"
              >
                {reply.trim() || ORIGINAL_REPLY}
              </blockquote>
              <p className="mt-1.5 text-caption text-text-tertiary">
                Not written by a person and not personalised. {replyChanged && "Changed from the copilot’s text. "}After each reply the ticket is marked solved.
              </p>
            </div>
            <p className="mt-3 rounded-sm bg-surface-inset px-3 py-2 text-body-s text-text-secondary inset-ring inset-ring-border-subtle">
              <span className="text-text-primary">A sent reply can’t be recalled.</span> A solved ticket can be reopened, but the customer will already have the reply.
            </p>
          </Card>

          <Card title="Policy and how each ticket was checked" aside={<Tag>Checked 10:18</Tag>}>
            <div className="rounded-sm bg-surface-inset px-3 py-2 inset-ring inset-ring-border-subtle">
              <p className="text-overline uppercase text-text-tertiary">Support policy · VIP accounts</p>
              <p className="mt-1 text-body-m text-text-primary">
                Tickets from VIP accounts need a reply written by a person. They can’t get a canned reply or be closed in bulk.
              </p>
            </div>
            <p className="mt-3 text-body-s text-text-secondary">
              Rule: VIP accounts get no canned reply. Limit: 0 VIP tickets in this action. Actual and margin are below, from the copilot’s CRM lookup of each ticket’s account.
            </p>
            <dl className="mt-3 grid grid-cols-4 gap-3">
              <Tile label="Checked" value={`${checked} of 40`} note="CRM answered" />
              <Tile label="Not VIP · passed" value={String(notVip.length)} note="May get the canned reply" />
              <Tile label="VIP" value={String(vipFound.length)} note={vipFound.length ? "Held for a person" : "None found"} />
              <Tile label="Not checked" value={String(unknown.length)} note={unknown.length ? "No result" : "All checked"} unavailable={unknown.length > 0} />
            </dl>

            {unknown.length > 0 && (
              <div className="mt-3 rounded-sm bg-status-unavailable-bg px-3 py-2 inset-ring inset-ring-dashed inset-ring-status-unavailable-border">
                <p className="flex items-center gap-2 text-label-m text-status-unavailable-fg">
                  <Glyph kind="unavailable" />
                  Not checked: VIP status for {unknownNames}
                </p>
                <p className="mt-1 text-body-s text-text-primary">
                  No decision. At 10:18 the copilot’s CRM lookup for ACC-20417 (T-5512) and ACC-20982 (T-5530) didn’t respond within 5 s, so nobody knows whether either account is VIP. This isn’t a finding that they are VIP, and it isn’t a rejection.
                </p>
                <p className="mt-1 text-body-s text-text-secondary">
                  The copilot’s proposal still includes both. Running it as it stands could send a canned reply to a VIP, and that can’t be recalled.
                </p>
              </div>
            )}

            <button
              type="button"
              aria-expanded={rawOpen}
              aria-controls="raw-record"
              onClick={() => setRawOpen((o) => !o)}
              className="mt-3 cursor-pointer text-label-m text-accent-text underline underline-offset-2"
            >
              {rawOpen ? "Hide" : "Show"} raw CRM lookup record
            </button>
            {rawOpen && (
              <pre
                id="raw-record"
                tabIndex={0}
                aria-label="Raw CRM lookup record"
                className="mt-2 max-h-56 overflow-auto rounded-sm bg-surface-inset p-3 font-mono text-code-m text-text-secondary inset-ring inset-ring-border-subtle"
              >
{`[
  { "tool": "crm.lookup_account", "time": "10:18",
    "input": { "account_id": "ACC-20417", "ticket": "T-5512" },
    "timeout_ms": 5000, "result": "timeout", "vip": "Not logged" },
  { "tool": "crm.lookup_account", "time": "10:18",
    "input": { "account_id": "ACC-20982", "ticket": "T-5530" },
    "timeout_ms": 5000, "result": "timeout", "vip": "Not logged" },
  { "tool": "crm.lookup_account", "calls": 38, "time": "10:18",
    "result": "ok", "vip": false }
]`}
              </pre>
            )}
          </Card>

          <Card
            title="Tickets"
            aside={
              <div role="tablist" aria-label="Filter tickets" className="flex gap-1">
                {(
                  [
                    ["all", "All", 40],
                    ["passed", "Not VIP", notVip.length],
                    ["attention", "No clear check", attentionCount],
                  ] as const
                ).map(([k, label, c]) => (
                  <button
                    key={k}
                    role="tab"
                    aria-selected={tab === k}
                    type="button"
                    onClick={() => setTab(k)}
                    onKeyDown={(e) => {
                      const order: Tab[] = ["all", "passed", "attention"];
                      const i = order.indexOf(tab);
                      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
                        const next = order[(i + (e.key === "ArrowRight" ? 1 : 2)) % 3];
                        setTab(next);
                        setTimeout(() => (e.currentTarget.parentElement?.querySelector(`[data-tab="${next}"]`) as HTMLElement | null)?.focus(), 0);
                      }
                    }}
                    data-tab={k}
                    tabIndex={tab === k ? 0 : -1}
                    className={`h-6 cursor-pointer rounded-full px-2.5 text-label-s ${tab === k ? "bg-surface-overlay text-text-primary inset-ring inset-ring-border-strong" : "text-text-secondary hover:bg-surface-overlay"}`}
                  >
                    {label} <span className="font-mono text-data-xs">{c}</span>
                  </button>
                ))}
              </div>
            }
          >
            <div
              tabIndex={0}
              role="region"
              aria-label="Ticket list, scrollable"
              className="max-h-80 overflow-auto rounded-sm inset-ring inset-ring-border-subtle"
            >
              <table className="w-full border-collapse text-left text-body-s">
                <caption className="sr-only">40 tickets in the proposed bulk action, with VIP check result and what happens to each</caption>
                <thead className="sticky top-0 bg-surface-overlay text-label-s text-text-secondary">
                  <tr>
                    {["Ticket", "Account", "Customer", "VIP check", "What happens"].map((h) => (
                      <th key={h} scope="col" className="h-7 px-2 font-medium">{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {shown.map((t) => {
                    const r = ticketResult(t);
                    return (
                      <tr key={t.id} className="h-7 border-t border-border-subtle">
                        <td className="px-2 font-mono text-data-xs text-text-primary">{t.id}</td>
                        <td className="px-2 font-mono text-data-xs text-text-secondary">{t.acct}</td>
                        <td className="px-2 text-text-secondary">{t.customer}</td>
                        <td className="px-2">
                          {t.vip === "no" && (
                            <span className="inline-flex items-center gap-1 text-status-positive-fg">
                              <Glyph kind="approved" size={12} /> Not VIP · passed
                            </span>
                          )}
                          {t.vip === "unknown" && <DecisionBadge state="unavailable" />}
                          {t.vip === "yes" && <DecisionBadge state="needs-review" label="VIP · needs a person" />}
                        </td>
                        <td className={`px-2 ${r.tone}`}>{r.text}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-caption text-text-tertiary">
              Tickets without a passed check are listed first. Showing <span className="font-mono">{shown.length}</span> of <span className="font-mono">40</span>.
            </p>
          </Card>
        </div>

        {/* ---------- right column ---------- */}
        <div className="flex w-120 shrink-0 flex-col gap-6">
          <section
            ref={reviewRef}
            tabIndex={-1}
            aria-label="Review panel"
            className="rounded-md bg-surface-overlay p-4 inset-ring inset-ring-border-default"
          >
            <div className="flex items-center justify-between gap-2">
              <DecisionBadge
                state={
                  phase === "sent" ? "executed" : phase === "rejected" ? "rejected" : phase === "sending" ? "edited" : "needs-review"
                }
              />
              <span className="text-caption text-text-tertiary">
                Proposed by Support copilot · <span className="font-mono">10:18</span>
              </span>
            </div>

            <h2 className="mt-3 text-heading-3 text-text-primary">
              {phase === "sent"
                ? `Sent ${n} replies and marked ${n} tickets solved`
                : phase === "rejected"
                  ? "Bulk action rejected. Nothing sent"
                  : `Reply to and solve ${edited ? n : 40} tickets with one canned reply`}
            </h2>

            {phase === "review" && (
              <p className="mt-2 text-body-s text-text-secondary">
                Needs review · VIP policy. 38 of 40 tickets passed the check; <span className="font-mono">2</span> have no result. The CRM didn’t respond for {unknownNames}, so the copilot couldn’t tell whether they’re VIP. Expires: <span className="font-mono">Not logged</span>.
              </p>
            )}

            {/* Consequence per choice */}
            {(phase === "review" || phase === "editing" || phase === "rejecting") && unknown.length > 0 && (
              <div className="mt-3">
                <h3 className="text-label-m text-text-primary">What happens to {unknownNames}</h3>
                <ul className="mt-1.5 divide-y divide-border-subtle rounded-sm bg-surface-raised inset-ring inset-ring-border-subtle">
                  <Choice
                    active={false}
                    name="Approve"
                    effect="Not available. It would send the canned reply to both and mark them solved with no VIP check. A reply to a VIP can’t be recalled."
                  />
                  <Choice
                    active={phase === "editing"}
                    name="Edit before running"
                    effect="Both stay open, with no reply and no change. You can retry the CRM check first: a ticket found not VIP joins the action; a VIP stays open for a reply written by a person."
                  />
                  <Choice
                    active={phase === "rejecting"}
                    name="Reject"
                    effect="Nothing is sent and nothing is solved, for all 40. Both stay open with the other 38."
                  />
                </ul>
              </div>
            )}

            {phase === "editing" && (
              <div className="mt-3 flex flex-col gap-3">
                <h3 ref={editRef} tabIndex={-1} className="text-heading-4 text-text-primary outline-offset-4">Edit before running</h3>
                <div className="rounded-sm bg-surface-raised p-3 inset-ring inset-ring-border-subtle">
                  <p className="text-label-s text-text-tertiary">Changes from the proposal</p>
                  <dl className="mt-1.5 flex flex-col gap-1 text-body-s">
                    <DiffRow label="Replies sent and tickets solved" before="40" after={String(n)} />
                    <DiffRow label="Tickets left open" before="0" after={String(leftOut.length)} />
                    <DiffRow label="Reply text" before={replyChanged ? ORIGINAL_REPLY : "Unchanged"} after={replyChanged ? reply.trim() || "(empty)" : "Unchanged"} text />
                  </dl>
                </div>

                {unknown.length > 0 ? (
                  <div className="flex items-center gap-3">
                    <Button onClick={runRetry} disabled={retry === "running"} aria-busy={retry === "running"}>
                      {retry === "running" ? "Checking the CRM…" : `Retry CRM check for ${unknown.length} tickets`}
                    </Button>
                    <span className="text-caption text-text-tertiary">Until checked, they stay open.</span>
                  </div>
                ) : (
                  retry === "done" && (
                    <p className="text-body-s text-text-secondary">
                      Retry finished <Tag>Simulated</Tag> T-5512 is not VIP and joins the action. T-5530 is VIP: it stays open for a reply written by a person.
                    </p>
                  )
                )}

                <div>
                  <label htmlFor="reply-edit" className="text-label-m text-text-secondary">Canned reply text</label>
                  <textarea
                    id="reply-edit"
                    value={reply}
                    onChange={(e) => setReply(e.target.value)}
                    rows={2}
                    className="mt-1 w-full resize-y rounded-sm bg-surface-inset px-3 py-2 font-mono text-code-m text-text-primary inset-ring inset-ring-border-strong"
                  />
                  {!reply.trim() && <p className="mt-1 text-caption text-status-negative-fg">The reply can’t be empty.</p>}
                </div>
              </div>
            )}

            {phase === "rejecting" && (
              <div className="mt-3">
                <label htmlFor="reject-reason" className="text-label-m text-text-secondary">Reason (optional)</label>
                <textarea
                  id="reject-reason"
                  ref={rejectRef}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  rows={2}
                  className="mt-1 w-full resize-y rounded-sm bg-surface-inset px-3 py-2 text-body-s text-text-primary inset-ring inset-ring-border-strong"
                />
              </div>
            )}

            {phase === "sending" && (
              <div className="mt-3 rounded-sm bg-surface-raised p-3 inset-ring inset-ring-border-subtle">
                <p className="text-body-m text-text-primary">
                  Runs in <span className="font-mono">{count}</span> s. You can cancel until it runs.
                </p>
                <div className="mt-2">
                  <svg width="160" height="12" viewBox="0 0 160 12" aria-hidden className="text-status-positive-fg">
                    <path className="cs-stroke" d="M2 8 C 20 0, 30 12, 50 6 S 90 2, 110 7 S 150 6, 158 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                  </svg>
                  <p className="text-caption text-text-tertiary">
                    Edited and approved by Support lead · <span className="font-mono">{signedAt}</span>
                  </p>
                </div>
                <p className="mt-2 text-caption text-status-attention-fg">A sent reply can’t be recalled from here.</p>
              </div>
            )}

            {phase === "sent" && (
              <div className="mt-3">
                <p ref={decisionRef} tabIndex={-1} className="text-body-s text-text-primary outline-offset-4">
                  Executed at <span className="font-mono">{sentAt}</span>. Edited and approved by Support lead. Support copilot sent “{reply.trim()}” to <span className="font-mono">{n}</span> customers and marked <span className="font-mono">{n}</span> tickets solved.
                </p>
                {leftOut.length > 0 && (
                  <p className="mt-2 text-body-s text-text-secondary">
                    {leftOut.length === 1 ? "1 ticket" : `${leftOut.length} tickets`} left open and untouched: {leftOut.map((t) => `${t.id}${t.vip === "yes" ? " (VIP, needs a written reply)" : " (VIP status not checked)"}`).join("; ")}.
                  </p>
                )}
                <p className="mt-2 text-body-s text-text-secondary">
                  Replies can’t be recalled. A solved ticket can be reopened, but its customer has already received the reply.
                </p>
              </div>
            )}

            {phase === "rejected" && (
              <div className="mt-3">
                <p ref={decisionRef} tabIndex={-1} className="text-body-s text-text-primary outline-offset-4">
                  Rejected by Support lead · bulk close. Nothing was sent and no ticket changed: all 40 stay open, including {unknownNames}. {reason.trim() ? `Reason: ${reason.trim()}` : "No reason given."} The copilot’s proposal stays on the record.
                </p>
              </div>
            )}

            {/* Actions: Approve · Edit before running · Reject */}
            {(phase === "review" || phase === "editing" || phase === "rejecting") && (
              <div className="mt-4 border-t border-border-subtle pt-3">
                <p className="mb-2 text-caption text-text-secondary">
                  A sent reply can’t be recalled. A solved ticket can be reopened, but the customer will already have the reply. Nothing is sent until you approve.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {phase === "review" && (
                    <>
                      <Button unavailable aria-describedby="approve-why">Approve all 40</Button>
                      <Button variant="primary" data-edit onClick={startEdit}>Edit before running</Button>
                      <Button onClick={() => setPhase("rejecting")}>Reject</Button>
                    </>
                  )}
                  {phase === "editing" && (
                    <>
                      <Button
                        variant="primary"
                        unavailable={n === 0 || !reply.trim() || retry === "running"}
                        aria-describedby="approve-why"
                        onClick={approveEdited}
                      >
                        Approve and send {n} replies
                      </Button>
                      <Button onClick={discardEdit}>Discard edits</Button>
                      <Button onClick={() => setPhase("rejecting")}>Reject</Button>
                    </>
                  )}
                  {phase === "rejecting" && (
                    <>
                      <Button onClick={reject}>Reject all 40, send nothing</Button>
                      <Button variant="ghost" onClick={() => setPhase(edited ? "editing" : "review")}>Back</Button>
                    </>
                  )}
                </div>
                {phase === "review" && (
                  <p id="approve-why" className="mt-2 text-caption text-status-attention-fg">
                    Approve is unavailable: <span className="font-mono">2</span> of 40 tickets have no VIP check result, and approving would reply to them without one. Use Edit before running.
                  </p>
                )}
                {phase === "editing" && (
                  <p id="approve-why" className="mt-2 text-caption text-text-secondary">
                    {retry === "running"
                      ? "Waiting for the CRM check to finish."
                      : n === 0
                        ? "Approve is unavailable: no ticket is left to send."
                        : !reply.trim()
                          ? "Approve is unavailable: the reply text is empty."
                          : `Approves exactly what the table shows: ${n} replies sent and ${n} tickets solved.${leftOut.length ? ` ${leftOut.map((t) => t.id).join(" and ")} stay open.` : ""}`}
                  </p>
                )}
              </div>
            )}

            {phase === "sending" && (
              <div className="mt-4 flex gap-2 border-t border-border-subtle pt-3">
                <Button ref={cancelRef} onClick={cancelSend}>Cancel</Button>
              </div>
            )}
          </section>

          <Card title="Copilot log" aside={<span className="font-mono text-data-xs text-text-tertiary">{log.length} entries</span>}>
            <ol aria-label="Copilot activity, newest first" className="flex max-h-120 flex-col overflow-auto" tabIndex={0}>
              {log.map((e, i) => (
                <li key={e.key} className={`relative flex gap-3 pb-3 ${e.fresh ? "cs-row" : ""}`}>
                  <span aria-hidden className="absolute top-5 bottom-0 left-2 w-px bg-border-default" style={{ display: i === log.length - 1 ? "none" : undefined }} />
                  <span className={`relative z-10 mt-0.5 flex h-4 w-4 items-center justify-center bg-surface-raised ${ROLE_FG[roleOf(e.state)]}`}>
                    <Glyph kind={e.state} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <DecisionBadge state={e.state} />
                      {e.qualifier && <Tag>{e.qualifier}</Tag>}
                      <span className="text-caption text-text-secondary">{e.actor}</span>
                      <span className={`ml-auto font-mono text-data-xs ${e.time === "Not logged" ? "text-text-secondary" : "text-text-tertiary"}`}>{e.time}</span>
                    </div>
                    <p className="mt-1 text-body-s text-text-primary">{e.text}</p>
                    {e.human && <p className="text-caption text-text-tertiary">Signed by a person</p>}
                  </div>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>
    </main>
  );
}

function roleOf(s: DState) {
  return (
    { proposed: "neutral", "needs-review": "attention", approved: "positive", edited: "positive", rejected: "negative", held: "neutral", executed: "positive", unavailable: "unavailable" } as const
  )[s];
}

function Tile({ label, value, note, unavailable }: { label: string; value: string; note: string; unavailable?: boolean }) {
  return (
    <div className={`rounded-sm bg-surface-inset px-3 py-2 ${unavailable ? "inset-ring inset-ring-dashed inset-ring-status-unavailable-border" : "inset-ring inset-ring-border-subtle"}`}>
      <dt className="text-label-s text-text-secondary">{label}</dt>
      <dd className="mt-0.5 font-mono text-metric-l text-text-primary">{value}</dd>
      <dd className="mt-0.5 truncate text-caption text-text-tertiary">{note}</dd>
    </div>
  );
}

function Choice({ name, effect, active }: { name: string; effect: string; active: boolean }) {
  return (
    <li className={`px-3 py-2 ${active ? "bg-accent-subtle" : ""}`}>
      <p className="text-label-m text-text-primary">
        {name}
        {active && <span className="ml-2 text-caption font-normal text-text-secondary">Selected</span>}
      </p>
      <p className="mt-0.5 text-body-s text-text-secondary">{effect}</p>
    </li>
  );
}

function DiffRow({ label, before, after, text }: { label: string; before: string; after: string; text?: boolean }) {
  const changed = before !== after;
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-text-secondary">{label}</dt>
      <dd className={`text-right ${text ? "" : "font-mono"} text-text-primary`}>
        {changed ? (
          <>
            <span className="text-text-tertiary line-through">{before}</span> <span aria-hidden>→</span>
            <span className="sr-only"> changed to </span> <span>{after}</span>
          </>
        ) : (
          <span className="text-text-secondary">Unchanged</span>
        )}
      </dd>
    </div>
  );
}
