"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  CANNED_REPLY,
  RAW_LOOKUPS,
  REPLY_NAME,
  RETRY_RESULT,
  tickets,
  UNCHECKED_IDS,
  type Ticket,
  type Vip,
} from "./data";
import {
  Button,
  DecisionBadge,
  DecisionGlyph,
  Panel,
  Qualifier,
  RunGlyph,
  decisionMeta,
  roleClasses,
  runMeta,
  type DecisionState,
  type RunState,
} from "./ui";

type Phase = "review" | "editing" | "edited" | "rejecting" | "countdown" | "executed" | "rejected";

type LogEntry = {
  id: number;
  time: string;
  actor: string;
  kind: "agent" | "person" | "check";
  state: DecisionState;
  text: string;
  detail?: string;
  fresh?: boolean;
};

const PERSON = "Support lead";

const initialLog: LogEntry[] = [
  {
    id: 6,
    time: "10:20",
    actor: "Support copilot",
    kind: "agent",
    state: "held",
    text: "No action. Waiting for a person to review the proposal. Nothing has been sent.",
  },
  {
    id: 5,
    time: "10:19",
    actor: "Support copilot",
    kind: "agent",
    state: "needs-review",
    text: "Proposed a bulk action on 40 tickets: send the canned reply, mark each Solved.",
    detail: "The proposal includes the 2 tickets with no VIP check.",
  },
  {
    id: 4,
    time: "10:18",
    actor: "CRM lookup",
    kind: "check",
    state: "unavailable",
    text: "No decision. The CRM didn't respond within 5 s for T-5512 (ACC-20417) and T-5530 (ACC-20982), so nothing ran. This isn't a rejection.",
  },
  {
    id: 3,
    time: "10:18",
    actor: "VIP check",
    kind: "check",
    state: "approved",
    text: "Approved by VIP check · 38 of 38 looked-up accounts are not VIP.",
  },
  {
    id: 2,
    time: "10:15",
    actor: "Support copilot",
    kind: "agent",
    state: "proposed",
    text: `Drafted the canned reply "${REPLY_NAME}".`,
  },
  {
    id: 1,
    time: "10:12",
    actor: "Support copilot",
    kind: "agent",
    state: "executed",
    text: 'Read queue "Where is my order?": 40 open tickets, no replies sent.',
  },
];

function plural(n: number, one: string, many = one + "s") {
  return `${n} ${n === 1 ? one : many}`;
}

function vipLabel(v: Vip) {
  return v === "no" ? "Not VIP" : v === "yes" ? "VIP" : "Not checked";
}

export default function Page() {
  const [phase, setPhase] = useState<Phase>("review");
  const [reply, setReply] = useState(CANNED_REPLY);
  const [draft, setDraft] = useState(CANNED_REPLY);
  const [savedExcluded, setSavedExcluded] = useState<Set<string>>(new Set());
  const [draftExcluded, setDraftExcluded] = useState<Set<string>>(new Set());
  const [overrides, setOverrides] = useState<Record<string, { vip: Vip; time: string }>>({});
  const [retrying, setRetrying] = useState(false);
  const [log, setLog] = useState<LogEntry[]>(initialLog);
  const [count, setCount] = useState(3);
  const [reason, setReason] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [signedAt, setSignedAt] = useState("");
  const [filter, setFilter] = useState<"all" | "no" | "unknown" | "yes">("all");
  const [announce, setAnnounce] = useState("");
  const startRef = useRef<number | null>(null);
  const nextId = useRef(100);

  const cancelRef = useRef<HTMLButtonElement>(null);
  const draftRef = useRef<HTMLTextAreaElement>(null);
  const rejectRef = useRef<HTMLTextAreaElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const editBtnRef = useRef<HTMLButtonElement>(null);

  const now = useCallback(() => {
    if (startRef.current === null) startRef.current = Date.now();
    const s = 10 * 3600 + 20 * 60 + 20 + Math.floor((Date.now() - startRef.current) / 1000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`;
  }, []);

  const addLog = useCallback(
    (e: Omit<LogEntry, "id" | "time" | "fresh"> & { time?: string }) => {
      const entry: LogEntry = { ...e, id: nextId.current++, time: e.time ?? now(), fresh: true };
      setLog((l) => [entry, ...l.map((x) => ({ ...x, fresh: false }))]);
      setAnnounce(`${entry.actor}: ${entry.text}`);
    },
    [now],
  );

  const vipOf = useCallback((t: Ticket): Vip => overrides[t.id]?.vip ?? t.vip, [overrides]);

  const counts = useMemo(() => {
    let no = 0, yes = 0, unknown = 0;
    for (const t of tickets) {
      const v = vipOf(t);
      if (v === "no") no++;
      else if (v === "yes") yes++;
      else unknown++;
    }
    return { no, yes, unknown };
  }, [vipOf]);

  const excluded = phase === "editing" ? draftExcluded : savedExcluded;
  const inProposal = phase === "review" || phase === "rejecting";
  const sendList = useMemo(
    () => tickets.filter((t) => vipOf(t) === "no" && !excluded.has(t.id)),
    [vipOf, excluded],
  );
  const savedSendList = useMemo(
    () => tickets.filter((t) => vipOf(t) === "no" && !savedExcluded.has(t.id)),
    [vipOf, savedExcluded],
  );
  const leftOut = tickets.filter((t) => !savedSendList.includes(t));
  const replyChanged = reply !== CANNED_REPLY;

  // Approve runs exactly what is on screen: the proposal as it stands.
  const unknownTickets = tickets.filter((t) => vipOf(t) === "unknown");
  const vipTickets = tickets.filter((t) => vipOf(t) === "yes");
  const approveReason =
    vipTickets.length > 0
      ? `${vipTickets.map((t) => t.id).join(", ")} ${vipTickets.length === 1 ? "is a VIP account" : "are VIP accounts"}. Policy: VIP tickets need a reply written by a person, so the proposal can't run as it stands. Use Edit before running to leave ${vipTickets.length === 1 ? "it" : "them"} out.`
      : unknownTickets.length > 0
        ? `${unknownTickets.map((t) => t.id).join(" and ")} ${unknownTickets.length === 1 ? "has" : "have"} no VIP check, and the proposal would send the canned reply to ${unknownTickets.length === 1 ? "it" : "them"} anyway. Use Edit before running to leave ${unknownTickets.length === 1 ? "it" : "them"} out.`
        : "";
  const approveUnavailable = approveReason !== "";

  // focus management
  useEffect(() => {
    if (phase === "countdown") cancelRef.current?.focus();
    if (phase === "editing") draftRef.current?.focus();
    if (phase === "rejecting") rejectRef.current?.focus();
    if (phase === "executed" || phase === "rejected" || phase === "edited") resultRef.current?.focus();
  }, [phase]);

  const execute = useCallback(() => {
    const n = savedSendList.length;
    const out = tickets.filter((t) => !savedSendList.includes(t));
    addLog({
      actor: "Support copilot",
      kind: "agent",
      state: "executed",
      text: `Sent the canned reply to ${plural(n, "customer")} and marked ${plural(n, "ticket")} Solved. ${out.length > 0 ? `${plural(out.length, "ticket")} left open, no reply sent.` : ""}`.trim(),
      detail: "Sent replies can't be recalled. Solved tickets can be reopened.",
    });
    setPhase("executed");
  }, [savedSendList, addLog]);

  useEffect(() => {
    if (phase !== "countdown") return;
    if (count <= 0) {
      execute();
      return;
    }
    const t = setTimeout(() => setCount((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, count, execute]);

  function startEdit() {
    setDraft(reply);
    setDraftExcluded(new Set(savedExcluded));
    setPhase("editing");
  }

  function saveEdit() {
    const t = now();
    const changes: string[] = [];
    const nextSend = tickets.filter((x) => vipOf(x) === "no" && !draftExcluded.has(x.id)).length;
    changes.push(`tickets 40 → ${nextSend}`);
    if (draft !== CANNED_REPLY) changes.push("reply text changed");
    setReply(draft);
    setSavedExcluded(new Set(draftExcluded));
    setSignedAt(t);
    addLog({
      actor: PERSON,
      kind: "person",
      state: "edited",
      time: t,
      text: `Edited by ${PERSON} before running: ${changes.join("; ")}.`,
    });
    setPhase("edited");
  }

  function approveEdited() {
    const t = now();
    setSignedAt(t);
    setCount(3);
    addLog({
      actor: PERSON,
      kind: "person",
      state: "approved",
      time: t,
      text: `Approved by ${PERSON}: send to ${plural(savedSendList.length, "ticket")}, mark Solved. Sends in 3 s.`,
    });
    setPhase("countdown");
  }

  function approveAsProposed() {
    // Only reachable when nothing is unchecked or VIP.
    const t = now();
    setSignedAt(t);
    setCount(3);
    addLog({
      actor: PERSON,
      kind: "person",
      state: "approved",
      time: t,
      text: `Approved by ${PERSON} as proposed: send to ${plural(savedSendList.length, "ticket")}, mark Solved. Sends in 3 s.`,
    });
    setPhase("countdown");
  }

  function cancelCountdown() {
    addLog({
      actor: PERSON,
      kind: "person",
      state: "held",
      text: `No action. ${PERSON} cancelled before it sent. Nothing was sent.`,
    });
    setPhase(replyChanged || savedExcluded.size > 0 || leftOut.length > 0 ? "edited" : "review");
  }

  function confirmReject() {
    const t = now();
    setSignedAt(t);
    addLog({
      actor: PERSON,
      kind: "person",
      state: "rejected",
      time: t,
      text: `Rejected by ${PERSON}${rejectReason.trim() ? ` · ${rejectReason.trim()}` : ""}. Nothing was sent; all 40 tickets stay open.`,
    });
    setPhase("rejected");
  }

  function retryCheck() {
    if (retrying) return;
    setRetrying(true);
    addLog({
      actor: "CRM lookup",
      kind: "check",
      state: "proposed",
      text: `Retrying the lookup for ${unknownTickets.map((t) => `${t.id} (${t.account})`).join(" and ")}, 5 s timeout.`,
    });
    const targets = unknownTickets;
    setTimeout(() => {
      const t = now();
      const next = { ...overrides };
      for (const tk of targets) next[tk.id] = { vip: RETRY_RESULT[tk.id] ?? "unknown", time: t };
      setOverrides(next);
      for (const tk of targets) {
        const r = RETRY_RESULT[tk.id];
        addLog({
          actor: "VIP check",
          kind: "check",
          state: r === "no" ? "approved" : "needs-review",
          time: t,
          text:
            r === "no"
              ? `Approved by VIP check · ${tk.id} (${tk.account}) is not VIP.`
              : `Needs review · ${tk.id} (${tk.account}) is VIP. Policy: a person writes the reply. It can't join a bulk reply.`,
        });
      }
      setRetrying(false);
    }, 900);
  }

  function reset() {
    setPhase("review");
    setReply(CANNED_REPLY);
    setDraft(CANNED_REPLY);
    setSavedExcluded(new Set());
    setDraftExcluded(new Set());
    setOverrides({});
    setLog(initialLog);
    setRejectReason("");
    setFilter("all");
    setAnnounce("");
    startRef.current = null;
  }

  const runState: RunState =
    phase === "executed"
      ? counts.unknown > 0
        ? "completed-errors"
        : "completed"
      : phase === "rejected"
        ? "cancelled"
        : "waiting";

  const sent = phase === "executed" ? savedSendList.length : 0;
  const decided = phase === "executed" || phase === "rejected";

  return (
    <main className="mx-auto max-w-content-max px-8 pb-16 pt-6 2xl:px-10">
      <p aria-live="polite" role="status" className="sr-only">
        {announce}
      </p>

      <header className="mb-6">
        <nav aria-label="Breadcrumb" className="mb-2 text-caption text-text-tertiary">
          Ridgeline Outfitters · Support · Queue <span className="text-text-secondary">Where is my order?</span> · Bulk action
        </nav>
        <h1 className="text-heading-3 text-text-primary">Review bulk action: close 40 tickets with one canned reply</h1>
        <p className="mt-1 max-w-content-prose text-body-m text-text-secondary">
          Support copilot proposed this at 10:19 after this morning&apos;s carrier delay. It is 10:20.{" "}
          {phase === "executed"
            ? `${plural(sent, "reply", "replies")} sent.`
            : phase === "rejected"
              ? "Nothing was sent."
              : "Nothing has been sent, and nothing will be until you decide."}
        </p>
      </header>

      <RunBanner
        state={runState}
        summary={
          phase === "executed"
            ? counts.unknown > 0
              ? `Completed with errors · ${plural(counts.unknown, "ticket")} had no VIP check because the CRM didn't respond in 5 s.`
              : `Completed · ${plural(sent, "reply", "replies")} sent, ${plural(sent, "ticket")} marked Solved.`
            : phase === "rejected"
              ? "Cancelled by Support lead. Nothing was sent; all 40 tickets stay open."
              : phase === "countdown"
                ? `Waiting for review · sending in ${count} s. You can cancel until it sends.`
                : "Waiting for review · 1 bulk action needs a decision. 0 of 40 replies sent."
        }
        action={
          decided ? null : (
            <Button
              onClick={() => {
                panelRef.current?.scrollIntoView({ block: "start" });
                const first = panelRef.current?.querySelector<HTMLElement>("button, textarea");
                first?.focus();
              }}
            >
              Go to decision
            </Button>
          )
        }
      />

      <div className="mt-6 flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-1 basis-[640px] flex-col gap-6">
          <Tiles
            total={40}
            checkedNotVip={counts.no}
            unchecked={counts.unknown}
            vip={counts.yes}
            sent={sent}
            plannedSends={phase === "review" || phase === "rejecting" ? 40 : sendList.length}
          />
          <ProposalPanel reply={reply} changed={replyChanged} phase={phase} sendCount={inProposal ? 40 : savedSendList.length} />
          <PolicyPanel
            counts={counts}
            overrides={overrides}
            retrying={retrying}
            canRetry={(phase === "review" || phase === "editing") && counts.unknown > 0}
            onRetry={retryCheck}
            unknownTickets={unknownTickets}
          />
          <TicketTable
            phase={phase}
            filter={filter}
            setFilter={setFilter}
            vipOf={vipOf}
            overrides={overrides}
            excluded={excluded}
            savedSendIds={new Set(savedSendList.map((t) => t.id))}
            inProposal={inProposal}
            editing={phase === "editing"}
            toggle={(id) =>
              setDraftExcluded((s) => {
                const n = new Set(s);
                if (n.has(id)) n.delete(id);
                else n.add(id);
                return n;
              })
            }
          />
        </div>

        <div className="flex w-panel-review shrink-0 flex-col gap-6 max-lg:w-full">
          <div ref={panelRef} className="scroll-mt-4">
            <ReviewPanel
              phase={phase}
              count={count}
              signedAt={signedAt}
              reply={reply}
              draft={draft}
              setDraft={setDraft}
              draftRef={draftRef}
              rejectRef={rejectRef}
              resultRef={resultRef}
              cancelRef={cancelRef}
              editBtnRef={editBtnRef}
              rejectReason={rejectReason}
              setRejectReason={setRejectReason}
              reason={reason}
              setReason={setReason}
              approveUnavailable={approveUnavailable}
              approveReason={approveReason}
              sendCount={sendList.length}
              savedSendCount={savedSendList.length}
              leftOut={leftOut}
              replyChanged={replyChanged}
              counts={counts}
              unknownTickets={unknownTickets}
              vipTickets={vipTickets}
              retrying={retrying}
              onRetry={retryCheck}
              onApprove={approveAsProposed}
              onEdit={startEdit}
              onSaveEdit={saveEdit}
              onCancelEdit={() => setPhase(replyChanged || savedExcluded.size > 0 ? "edited" : "review")}
              onApproveEdited={approveEdited}
              onCancelCountdown={cancelCountdown}
              onReject={() => setPhase("rejecting")}
              onKeepReviewing={() => setPhase(replyChanged || savedExcluded.size > 0 ? "edited" : "review")}
              onConfirmReject={confirmReject}
            />
          </div>
          <LogPanel entries={log} />
        </div>
      </div>

      <footer className="mt-10 flex items-center justify-between border-t border-border-subtle pt-4 text-caption text-text-tertiary">
        <span>All data on this screen is fictional. State is kept in memory only.</span>
        <button type="button" onClick={reset} className="rounded-sm px-1 text-accent-text underline underline-offset-2 hover:text-accent-hover">
          Reset this demo
        </button>
      </footer>
    </main>
  );
}

/* ───────────── Run status banner ───────────── */

function RunBanner({ state, summary, action }: { state: RunState; summary: string; action: React.ReactNode }) {
  const m = runMeta[state];
  return (
    <section
      aria-label="Run status"
      className={`flex items-center justify-between gap-4 rounded-md px-3 py-2 ${roleClasses[m.role]}`}
    >
      <p className="flex items-center gap-2 text-body-m text-text-primary">
        <span className={`inline-flex items-center gap-1.5 text-label-m ${state === "waiting" ? "text-status-attention-fg" : state === "completed-errors" ? "text-status-fault-fg" : "text-status-neutral-fg"}`}>
          <RunGlyph state={state} size={16} />
          {m.label}
        </span>
        <span className="text-text-secondary">{summary}</span>
      </p>
      {action}
    </section>
  );
}

/* ───────────── Tiles ───────────── */

function Tiles({
  total,
  checkedNotVip,
  unchecked,
  vip,
  sent,
  plannedSends,
}: {
  total: number;
  checkedNotVip: number;
  unchecked: number;
  vip: number;
  sent: number;
  plannedSends: number;
}) {
  const tiles = [
    { label: "Tickets in proposal", value: String(total), note: "open, “Where is my order?”" },
    { label: "Checked · not VIP", value: String(checkedNotVip), note: "CRM lookup 10:18" },
    { label: "Not checked", value: String(unchecked), note: unchecked > 0 ? "CRM timed out after 5 s" : "all looked up" },
    { label: "VIP", value: String(vip), note: vip > 0 ? "need a person-written reply" : "none found in checked tickets" },
    { label: "Replies sent", value: String(sent), note: `${plannedSends} would be sent` },
  ];
  return (
    <ul className="grid grid-cols-5 gap-3" aria-label="Summary">
      {tiles.map((t) => (
        <li key={t.label} className="rounded-md bg-surface-raised p-3 inset-ring inset-ring-border-subtle">
          <p className="text-label-s text-text-secondary">{t.label}</p>
          <p className="font-mono text-metric-l text-text-primary">{t.value}</p>
          <p className="text-caption text-text-tertiary">{t.note}</p>
        </li>
      ))}
    </ul>
  );
}

/* ───────────── Proposal ───────────── */

function ProposalPanel({
  reply,
  changed,
  phase,
  sendCount,
}: {
  reply: string;
  changed: boolean;
  phase: Phase;
  sendCount: number;
}) {
  const edited = phase !== "review" && phase !== "rejecting" && phase !== "editing";
  return (
    <Panel
      id="proposal"
      title="What will happen"
      aside={
        edited && (changed || sendCount !== 40) ? (
          <DecisionBadge state="edited" />
        ) : (
          <DecisionBadge state="needs-review" />
        )
      }
    >
      <ol className="grid grid-cols-3 gap-3 text-body-s">
        <li className="rounded-sm bg-surface-inset p-3">
          <p className="text-overline uppercase text-text-tertiary">1 · Tickets</p>
          <p className="mt-1 text-text-primary">
            <span className="font-mono">{sendCount}</span> tickets in queue “Where is my order?”
          </p>
        </li>
        <li className="rounded-sm bg-surface-inset p-3">
          <p className="text-overline uppercase text-text-tertiary">2 · Reply sent to each</p>
          <p className="mt-1 text-text-primary">The same canned reply, “{REPLY_NAME}”. No one writes it per customer.</p>
        </li>
        <li className="rounded-sm bg-surface-inset p-3">
          <p className="text-overline uppercase text-text-tertiary">3 · Then</p>
          <p className="mt-1 text-text-primary">
            Each ticket is marked <span className="font-semibold">Solved</span>. A solved ticket can be reopened.
          </p>
        </li>
      </ol>
      <div className="mt-3">
        <div className="mb-1 flex items-center justify-between">
          <h3 className="text-label-m text-text-secondary">Canned reply text</h3>
          {changed && <Qualifier>Edited by Support lead</Qualifier>}
        </div>
        <pre className="whitespace-pre-wrap rounded-sm bg-surface-inset p-3 font-mono text-code-m text-text-primary">{reply}</pre>
        <p className="mt-1 text-caption text-text-tertiary">
          Placeholders in braces are filled in per ticket when the reply is sent.
        </p>
      </div>
    </Panel>
  );
}

/* ───────────── Policy and checks ───────────── */

function PolicyPanel({
  counts,
  overrides,
  retrying,
  canRetry,
  onRetry,
  unknownTickets,
}: {
  counts: { no: number; yes: number; unknown: number };
  overrides: Record<string, { vip: Vip; time: string }>;
  retrying: boolean;
  canRetry: boolean;
  onRetry: () => void;
  unknownTickets: Ticket[];
}) {
  const cells = [
    { k: "Rule", v: "VIP tickets get a reply written by a person" },
    { k: "Limit", v: "0 VIP tickets in a bulk action" },
    {
      k: "Actual",
      v: `${counts.yes} VIP of ${counts.no + counts.yes} checked · ${counts.unknown} not checked`,
      mono: true,
    },
    {
      k: "Margin",
      v: counts.unknown > 0 ? "Not known for " + counts.unknown + " tickets" : counts.yes > 0 ? `Over by ${counts.yes}` : "0 over",
    },
  ];
  const retried = Object.entries(overrides);
  return (
    <Panel
      id="policy"
      title="Policy and how each ticket was checked"
      aside={<Qualifier>Support policy · VIP replies</Qualifier>}
    >
      <p className="max-w-content-prose text-body-m text-text-secondary">
        Tickets from VIP accounts need a reply written by a person. They can&apos;t get a canned reply or be closed in
        bulk. Support copilot looked up each ticket&apos;s account in the CRM at 10:18.
      </p>
      <dl className="mt-3 grid grid-cols-4 gap-3">
        {cells.map((c) => (
          <div key={c.k} className="rounded-sm bg-surface-inset p-3">
            <dt className="text-overline uppercase text-text-tertiary">{c.k}</dt>
            <dd className={`mt-1 text-body-s text-text-primary ${c.mono ? "font-mono text-data-xs" : ""}`}>{c.v}</dd>
          </div>
        ))}
      </dl>

      <ul className="mt-3 divide-y divide-border-subtle rounded-sm inset-ring inset-ring-border-subtle">
        <li className="flex items-start gap-3 p-3">
          <span className="mt-0.5 text-status-positive-fg"><DecisionGlyph state="approved" /></span>
          <div className="min-w-0 text-body-s">
            <p className="text-text-primary">
              <span className="font-mono">{counts.no}</span> tickets · Passed
            </p>
            <p className="text-text-secondary">
              The CRM lookup returned the account and its VIP flag was off. Checked at 10:18
              {retried.some(([, v]) => v.vip === "no") ? ", plus the retried lookups below" : ""}.
            </p>
          </div>
        </li>
        {unknownTickets.map((t) => (
          <li key={t.id} className="flex items-start gap-3 p-3">
            <span className="mt-0.5 text-status-unavailable-fg"><DecisionGlyph state="unavailable" /></span>
            <div className="min-w-0 flex-1 text-body-s">
              <p className="flex flex-wrap items-center gap-2 text-text-primary">
                <span className="font-mono">{t.id}</span>
                <span className="font-mono text-text-secondary">{t.account}</span>
                <DecisionBadge state="unavailable" />
                <Qualifier>Not checked · VIP rule</Qualifier>
              </p>
              <p className="mt-1 text-text-secondary">
                No decision. The CRM didn&apos;t respond within 5 s at 10:18, so nothing ran for this account. This
                isn&apos;t a rejection, and it isn&apos;t a pass: the copilot kept this ticket in the proposal anyway.
              </p>
              <details className="mt-1">
                <summary className="w-fit cursor-pointer rounded-sm text-caption text-accent-text hover:text-accent-hover">
                  Raw record · crm.get_account
                </summary>
                <pre className="mt-1 whitespace-pre-wrap rounded-sm bg-surface-inset p-3 font-mono text-code-m text-text-secondary">{RAW_LOOKUPS[t.id]}</pre>
              </details>
            </div>
          </li>
        ))}
        {retried.map(([id, v]) => (
          <li key={id} className="flex items-start gap-3 p-3">
            <span className={v.vip === "no" ? "mt-0.5 text-status-positive-fg" : "mt-0.5 text-status-attention-fg"}>
              <DecisionGlyph state={v.vip === "no" ? "approved" : "needs-review"} />
            </span>
            <p className="text-body-s text-text-secondary">
              <span className="font-mono text-text-primary">{id}</span> · retried at{" "}
              <span className="font-mono">{v.time}</span>:{" "}
              {v.vip === "no"
                ? "not VIP. It can stay in a bulk reply."
                : "VIP. It needs a reply written by a person and leaves the bulk action."}
            </p>
          </li>
        ))}
      </ul>

      {canRetry && (
        <div className="mt-3 flex items-center gap-3">
          <Button onClick={onRetry} disabled={retrying}>
            {retrying ? "Checking the CRM…" : `Retry the CRM check for ${plural(unknownTickets.length, "ticket")}`}
          </Button>
          <p className="text-caption text-text-tertiary">Read-only. Sends nothing to customers.</p>
        </div>
      )}
    </Panel>
  );
}

/* ───────────── Ticket table ───────────── */

function TicketTable({
  phase,
  filter,
  setFilter,
  vipOf,
  overrides,
  excluded,
  savedSendIds,
  inProposal,
  editing,
  toggle,
}: {
  phase: Phase;
  filter: "all" | "no" | "unknown" | "yes";
  setFilter: (f: "all" | "no" | "unknown" | "yes") => void;
  vipOf: (t: Ticket) => Vip;
  overrides: Record<string, { vip: Vip; time: string }>;
  excluded: Set<string>;
  savedSendIds: Set<string>;
  inProposal: boolean;
  editing: boolean;
  toggle: (id: string) => void;
}) {
  const [active, setActive] = useState(0);
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);

  const rows = tickets.filter((t) => filter === "all" || vipOf(t) === filter);
  const c = { no: 0, unknown: 0, yes: 0 };
  tickets.forEach((t) => (c[vipOf(t)]++));
  const filters: { key: typeof filter; label: string; n: number }[] = [
    { key: "all", label: "All", n: 40 },
    { key: "no", label: "Not VIP", n: c.no },
    { key: "unknown", label: "Not checked", n: c.unknown },
    ...(c.yes > 0 ? [{ key: "yes" as const, label: "VIP", n: c.yes }] : []),
  ];

  function onKey(e: React.KeyboardEvent, i: number, t: Ticket) {
    let n = i;
    if (e.key === "ArrowDown") n = Math.min(rows.length - 1, i + 1);
    else if (e.key === "ArrowUp") n = Math.max(0, i - 1);
    else if (e.key === "Home") n = 0;
    else if (e.key === "End") n = rows.length - 1;
    else if (e.key === " " && editing && vipOf(t) === "no") {
      e.preventDefault();
      toggle(t.id);
      return;
    } else return;
    e.preventDefault();
    setActive(n);
    rowRefs.current[n]?.focus();
  }

  function action(t: Ticket): { state: DecisionState; text: string; qual?: string } {
    const v = vipOf(t);
    if (phase === "rejected") return { state: "held", text: "No action · stays open" };
    if (inProposal) {
      return {
        state: "proposed",
        text: "Send reply, mark Solved",
        qual: v === "unknown" ? "No VIP check" : v === "yes" ? "VIP" : undefined,
      };
    }
    const sending = v === "no" && !excluded.has(t.id) && (editing || savedSendIds.has(t.id));
    if (sending) {
      return phase === "executed"
        ? { state: "executed", text: "Reply sent · Solved" }
        : { state: "proposed", text: "Send reply, mark Solved" };
    }
    return {
      state: "held",
      text:
        v === "unknown"
          ? "No action · no VIP check"
          : v === "yes"
            ? "No action · needs a person"
            : "No action · held back",
    };
  }

  return (
    <Panel
      id="tickets"
      title="The 40 tickets"
      aside={
        <div role="group" aria-label="Filter tickets" className="flex gap-1">
          {filters.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => {
                setFilter(f.key);
                setActive(0);
              }}
              className={`inline-flex h-6 items-center gap-1.5 rounded-pill px-2.5 text-label-s ${
                filter === f.key
                  ? "bg-surface-overlay text-text-primary inset-ring inset-ring-border-strong"
                  : "text-text-secondary hover:bg-surface-overlay"
              }`}
            >
              {f.label} <span className="font-mono">{f.n}</span>
            </button>
          ))}
        </div>
      }
    >
      <p className="mb-2 text-caption text-text-tertiary">
        One tab stop: use ↑ ↓ Home End to move between rows.
        {editing && " Space includes or holds back the focused row."}
      </p>
      <div className="max-h-[392px] overflow-auto rounded-sm inset-ring inset-ring-border-subtle" tabIndex={-1}>
        <table className="w-full border-collapse text-body-s">
          <caption className="sr-only">
            Tickets in the bulk action, with VIP check result and what happens to each
          </caption>
          <thead className="sticky top-0 z-10 bg-surface-overlay text-left text-label-s text-text-secondary">
            <tr>
              {editing && <th scope="col" className="w-9 px-2 py-1 font-medium"><span className="sr-only">Include</span></th>}
              <th scope="col" className="px-2 py-1 font-medium">Ticket</th>
              <th scope="col" className="px-2 py-1 font-medium">Account</th>
              <th scope="col" className="px-2 py-1 font-medium">Customer · order</th>
              <th scope="col" className="px-2 py-1 font-medium">VIP check</th>
              <th scope="col" className="px-2 py-1 font-medium">{inProposal ? "If approved as proposed" : phase === "executed" ? "Result" : "Under the edited action"}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((t, i) => {
              const v = vipOf(t);
              const a = action(t);
              const flagged = v !== "no";
              return (
                <tr
                  key={t.id}
                  ref={(el) => {
                    rowRefs.current[i] = el;
                  }}
                  tabIndex={i === Math.min(active, rows.length - 1) ? 0 : -1}
                  onFocus={() => setActive(i)}
                  onKeyDown={(e) => onKey(e, i, t)}
                  className={`row-focus h-7 border-b border-border-subtle last:border-b-0 hover:bg-surface-overlay ${flagged ? "bg-status-unavailable-bg/40" : ""}`}
                >
                  {editing && (
                    <td className="px-2">
                      {v === "no" ? (
                        <input
                          type="checkbox"
                          tabIndex={-1}
                          checked={!excluded.has(t.id)}
                          onChange={() => toggle(t.id)}
                          aria-label={`Include ${t.id}`}
                          className="size-4 accent-[var(--cs-accent-default)]"
                        />
                      ) : (
                        <span className="text-text-tertiary" title="Can't be included">–</span>
                      )}
                    </td>
                  )}
                  <td className="whitespace-nowrap px-2 font-mono text-data-xs text-text-primary">{t.id}</td>
                  <td className="whitespace-nowrap px-2 font-mono text-data-xs text-text-secondary">{t.account}</td>
                  <td className="whitespace-nowrap px-2 text-text-secondary">
                    <span className="text-text-primary">{t.customer}</span>{" "}
                    <span className="font-mono text-data-xs text-text-tertiary">{t.order}</span>
                  </td>
                  <td className="whitespace-nowrap px-2">
                    {v === "unknown" ? (
                      <span className="inline-flex items-center gap-1.5 text-status-unavailable-fg">
                        <DecisionGlyph state="unavailable" size={14} />
                        <span className="text-label-s">Not checked</span>
                        <span className="text-caption text-text-tertiary">CRM timed out, 5 s</span>
                      </span>
                    ) : v === "yes" ? (
                      <span className="inline-flex items-center gap-1.5 text-status-attention-fg">
                        <DecisionGlyph state="needs-review" size={14} />
                        <span className="text-label-s">VIP</span>
                        <span className="font-mono text-caption text-text-tertiary">{overrides[t.id]?.time}</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-status-positive-fg">
                        <DecisionGlyph state="approved" size={14} />
                        <span className="text-label-s">{vipLabel(v)}</span>
                        <span className="font-mono text-caption text-text-tertiary">{overrides[t.id]?.time ?? "10:18"}</span>
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-2">
                    <span
                      className={`inline-flex items-center gap-1.5 ${
                        a.state === "executed" ? "text-status-positive-fg" : "text-text-secondary"
                      }`}
                    >
                      <DecisionGlyph state={a.state} size={14} />
                      <span className="text-label-s">{a.text}</span>
                      {a.qual && <Qualifier>{a.qual}</Qualifier>}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ───────────── Review panel ───────────── */

type ReviewProps = {
  phase: Phase;
  count: number;
  signedAt: string;
  reply: string;
  draft: string;
  setDraft: (s: string) => void;
  draftRef: React.RefObject<HTMLTextAreaElement | null>;
  rejectRef: React.RefObject<HTMLTextAreaElement | null>;
  resultRef: React.RefObject<HTMLHeadingElement | null>;
  cancelRef: React.RefObject<HTMLButtonElement | null>;
  editBtnRef: React.RefObject<HTMLButtonElement | null>;
  rejectReason: string;
  setRejectReason: (s: string) => void;
  reason: string;
  setReason: (s: string) => void;
  approveUnavailable: boolean;
  approveReason: string;
  sendCount: number;
  savedSendCount: number;
  leftOut: Ticket[];
  replyChanged: boolean;
  counts: { no: number; yes: number; unknown: number };
  unknownTickets: Ticket[];
  vipTickets: Ticket[];
  retrying: boolean;
  onRetry: () => void;
  onApprove: () => void;
  onEdit: () => void;
  onSaveEdit: () => void;
  onCancelEdit: () => void;
  onApproveEdited: () => void;
  onCancelCountdown: () => void;
  onReject: () => void;
  onKeepReviewing: () => void;
  onConfirmReject: () => void;
};

const IRREVERSIBLE =
  "A sent reply can't be recalled from here. A solved ticket can be reopened, but the customer has already received the reply.";

function Signer({ animate, at, text }: { animate: boolean; at: string; text: string }) {
  return (
    <div className="mt-3" aria-hidden={false}>
      <div className={`h-0.5 w-40 bg-text-primary ${animate ? "cs-stroke" : ""}`} aria-hidden="true" />
      <p className={`mt-1 text-caption text-text-secondary ${animate ? "cs-signer" : ""}`}>
        {text} · <span className="font-mono">{at}</span>
      </p>
    </div>
  );
}

function ReviewPanel(p: ReviewProps) {
  const phase = p.phase;
  const otherNames = p.unknownTickets.length > 0 ? p.unknownTickets.map((t) => t.id).join(" and ") : "";

  const badge: DecisionState =
    phase === "executed"
      ? "executed"
      : phase === "rejected"
        ? "rejected"
        : phase === "countdown"
          ? "approved"
          : phase === "edited"
            ? "edited"
            : "needs-review";

  const leftOutIds = p.leftOut.map((t) => t.id);

  return (
    <section
      aria-labelledby="review-h"
      className="rounded-md bg-surface-raised inset-ring inset-ring-border-default"
    >
      <header className="flex items-center justify-between gap-3 border-b border-border-subtle px-3 py-2">
        <h2 id="review-h" className="text-heading-4 text-text-primary">
          Your decision
        </h2>
        <DecisionBadge state={badge} />
      </header>
      <div className="flex flex-col gap-3 p-3">
        {(phase === "review" || phase === "rejecting" || phase === "editing") && (
          <>
            <div>
              <p className="text-caption text-text-tertiary">
                Support copilot · proposed <span className="font-mono">10:19</span>
              </p>
              <h3 className="mt-0.5 text-heading-4 text-text-primary">
                Send one canned reply to 40 customers and mark 40 tickets Solved
              </h3>
              <p className="mt-1 text-body-s text-text-secondary">
                Needs review · VIP replies policy. {p.counts.no} of 40 tickets passed the VIP check;{" "}
                {p.counts.unknown > 0 ? `${p.counts.unknown} have no result` : `${p.counts.yes} turned out to be VIP`}.
              </p>
            </div>

            <UncheckedOutcomes
              unknown={p.unknownTickets}
              vip={p.vipTickets}
              counts={p.counts}
              retrying={p.retrying}
              onRetry={p.onRetry}
              canRetry={phase !== "rejecting"}
              highlight={phase === "editing" ? "edit" : phase === "rejecting" ? "reject" : undefined}
            />
          </>
        )}

        {phase === "review" && (
          <>
            <p className="rounded-sm bg-surface-inset p-3 text-body-s text-text-secondary">
              <span className="text-text-primary">Approve</span> would send <span className="font-mono">40</span>{" "}
              replies and mark <span className="font-mono">40</span> tickets Solved. {IRREVERSIBLE}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={p.approveUnavailable ? "secondary" : "primary"}
                unavailable={p.approveUnavailable}
                aria-describedby={p.approveUnavailable ? "approve-why" : undefined}
                onClick={p.onApprove}
              >
                Approve
              </Button>
              <Button
                ref={p.editBtnRef}
                variant={p.approveUnavailable ? "primary" : "secondary"}
                onClick={p.onEdit}
              >
                Edit before running
              </Button>
              <Button onClick={p.onReject}>Reject</Button>
            </div>
            {p.approveUnavailable && (
              <p id="approve-why" className="text-caption text-status-attention-fg">
                Approve is unavailable: {p.approveReason}
              </p>
            )}
          </>
        )}

        {phase === "editing" && (
          <div className="flex flex-col gap-3">
            <div>
              <label htmlFor="reply-edit" className="mb-1 block text-label-m text-text-primary">
                Canned reply text
              </label>
              <textarea
                id="reply-edit"
                ref={p.draftRef}
                value={p.draft}
                onChange={(e) => p.setDraft(e.target.value)}
                rows={8}
                className="w-full resize-y rounded-sm bg-surface-inset p-3 font-mono text-code-m text-text-primary inset-ring inset-ring-border-strong"
              />
              <p className="text-caption text-text-tertiary">Every included customer gets this exact text.</p>
            </div>
            <div className="rounded-sm bg-surface-inset p-3 text-body-s text-text-secondary">
              <p className="text-text-primary">
                Sends to <span className="font-mono">{p.sendCount}</span> of 40 tickets
              </p>
              <p>
                Left out, with no reply and the ticket still open:{" "}
                <span className="font-mono">{40 - p.sendCount}</span>
                {p.unknownTickets.length > 0 && <> · includes {otherNames}, which have no VIP check</>}. Untick rows in the table to hold back more.
              </p>
            </div>
            <p className="text-caption text-text-secondary">{IRREVERSIBLE}</p>
            <div className="flex gap-2">
              <Button variant="primary" onClick={p.onSaveEdit} unavailable={p.draft.trim() === ""}>
                Save edit
              </Button>
              <Button onClick={p.onCancelEdit}>Discard edit</Button>
            </div>
          </div>
        )}

        {phase === "rejecting" && (
          <div className="flex flex-col gap-2">
            <label htmlFor="reject-reason" className="text-label-m text-text-primary">
              Reason (optional)
            </label>
            <textarea
              id="reject-reason"
              ref={p.rejectRef}
              value={p.rejectReason}
              onChange={(e) => p.setRejectReason(e.target.value)}
              rows={3}
              className="w-full rounded-sm bg-surface-inset p-3 text-body-s text-text-primary inset-ring inset-ring-border-strong"
            />
            <p className="text-body-s text-text-secondary">
              Nothing is sent and all 40 tickets stay open, including the {p.counts.unknown > 0 ? `${p.counts.unknown} with no VIP check` : "VIP tickets"}.
            </p>
            <div className="flex gap-2">
              <Button onClick={p.onConfirmReject}>Reject the proposal</Button>
              <Button variant="ghost" onClick={p.onKeepReviewing}>
                Keep reviewing
              </Button>
            </div>
          </div>
        )}

        {phase === "edited" && (
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-caption text-text-tertiary">
                Edited by {PERSON} · <span className="font-mono">{p.signedAt}</span>
              </p>
              <h3 id="edited-h" ref={p.resultRef} tabIndex={-1} className="mt-0.5 text-heading-4 text-text-primary">
                Send one canned reply to {p.savedSendCount} customers and mark {p.savedSendCount} tickets Solved
              </h3>
            </div>
            <Diff
              before={40}
              after={p.savedSendCount}
              leftOut={leftOutIds}
              replyChanged={p.replyChanged}
              reply={p.reply}
            />
            <Signer animate text={`Edited by ${PERSON}`} at={p.signedAt} />
            <p className="rounded-sm bg-surface-inset p-3 text-body-s text-text-secondary">
              Approve would send <span className="font-mono">{p.savedSendCount}</span> replies and mark{" "}
              <span className="font-mono">{p.savedSendCount}</span> tickets Solved.{" "}
              {p.leftOut.length > 0 && (
                <>
                  <span className="font-mono">{p.leftOut.length}</span> tickets stay open with no reply. </>
              )}
              {IRREVERSIBLE}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="primary" onClick={p.onApproveEdited} unavailable={p.savedSendCount === 0}>
                Approve edited version
              </Button>
              <Button onClick={p.onEdit}>Edit again</Button>
              <Button onClick={p.onReject}>Reject</Button>
            </div>
          </div>
        )}

        {phase === "countdown" && (
          <div className="flex flex-col gap-3">
            <h3 className="text-heading-4 text-text-primary">
              Approved by {PERSON}. Sending <span className="font-mono">{p.savedSendCount}</span> replies in{" "}
              <span className="font-mono">{p.count}</span> s.
            </h3>
            <Signer animate text={`Approved by ${PERSON}`} at={p.signedAt} />
            <p className="text-body-s text-text-secondary">
              You can cancel until it sends. {IRREVERSIBLE}
            </p>
            <div>
              <Button ref={p.cancelRef} onClick={p.onCancelCountdown}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        {phase === "executed" && (
          <div className="flex flex-col gap-3">
            <h3 ref={p.resultRef} tabIndex={-1} className="text-heading-4 text-text-primary">
              Executed. {p.savedSendCount} replies sent, {p.savedSendCount} tickets marked Solved.
            </h3>
            <Signer animate={false} text={`Approved by ${PERSON}`} at={p.signedAt} />
            <ul className="flex flex-col gap-2 text-body-s text-text-secondary">
              <li>
                Support copilot sent the canned reply after {PERSON} approved it at <span className="font-mono">{p.signedAt}</span>. {IRREVERSIBLE}
              </li>
              {p.leftOut.length > 0 && (
                <li>
                  <span className="text-text-primary">{p.leftOut.length} tickets left open, no reply:</span>{" "}
                  <span className="font-mono">{p.leftOut.map((t) => t.id).join(", ")}</span>.{" "}
                  {p.unknownTickets.length > 0
                    ? `${p.unknownTickets.map((t) => t.id).join(" and ")} still have no VIP check. A person needs to check the account before replying.`
                    : "A person needs to reply to them."}
                </li>
              )}
            </ul>
          </div>
        )}

        {phase === "rejected" && (
          <div className="flex flex-col gap-3">
            <h3 ref={p.resultRef} tabIndex={-1} className="text-heading-4 text-text-primary">
              Rejected by {PERSON}.
            </h3>
            <p className="text-body-s text-text-secondary">
              No action. Nothing was sent, and all 40 tickets are still open
              {p.rejectReason.trim() ? <>. Reason: “{p.rejectReason.trim()}”</> : "."}
            </p>
            <Signer animate text={`Rejected by ${PERSON}`} at={p.signedAt} />
          </div>
        )}
      </div>
    </section>
  );
}

function UncheckedOutcomes({
  unknown,
  vip,
  counts,
  retrying,
  onRetry,
  canRetry,
  highlight,
}: {
  unknown: Ticket[];
  vip: Ticket[];
  counts: { no: number; yes: number; unknown: number };
  retrying: boolean;
  onRetry: () => void;
  canRetry: boolean;
  highlight?: "edit" | "reject";
}) {
  const focusIds = [...unknown, ...vip].map((t) => t.id);
  const subject = focusIds.length > 0 ? focusIds.join(" and ") : "the VIP tickets";
  const resolvedNotVip = tickets.filter((t) => UNCHECKED_IDS.includes(t.id)).length - unknown.length - vip.length;
  const rows: { key: "approve" | "edit" | "reject"; title: string; body: string; state: DecisionState }[] = [
    {
      key: "approve",
      title: "Approve as proposed",
      state: "unavailable",
      body:
        unknown.length > 0
          ? `Unavailable. ${subject} get the canned reply and are marked Solved with no VIP check. If either is VIP, the policy is broken and the reply can't be recalled.`
          : vip.length > 0
            ? `Unavailable. ${vip.map((t) => t.id).join(" and ")} (VIP) would get the canned reply and be marked Solved, against policy.`
            : "Available. All 40 tickets passed the VIP check.",
    },
    {
      key: "edit",
      title: "Edit before running",
      state: "edited",
      body: `${subject} are left out: no reply, ticket stays open, listed for a person to check. The other ${40 - focusIds.length} get the reply and are marked Solved${resolvedNotVip > 0 ? `, including ${resolvedNotVip} cleared on retry` : ""}.`,
    },
    {
      key: "reject",
      title: "Reject",
      state: "rejected",
      body: `Nothing is sent. All 40 tickets stay open, including ${subject}.`,
    },
  ];
  return (
    <div>
      <h3 className="mb-1 flex items-center justify-between text-label-m text-text-primary">
        <span>What happens to {subject}</span>
      </h3>
      <ul className="divide-y divide-border-subtle rounded-sm inset-ring inset-ring-border-subtle">
        {rows.map((r) => (
          <li key={r.key} className={`flex gap-2 p-2 ${highlight === r.key ? "bg-surface-overlay" : ""}`}>
            <span className={`mt-0.5 ${r.key === "approve" && r.state === "unavailable" ? "text-status-unavailable-fg" : "text-text-secondary"}`}>
              <DecisionGlyph state={r.key === "approve" ? "unavailable" : r.key === "edit" ? "edited" : "rejected"} size={14} />
            </span>
            <div className="text-body-s">
              <p className="text-label-m text-text-primary">{r.title}</p>
              <p className="text-text-secondary">{r.body}</p>
            </div>
          </li>
        ))}
      </ul>
      {canRetry && counts.unknown > 0 && (
        <div className="mt-2 flex items-center gap-2">
          <Button variant="ghost" onClick={onRetry} disabled={retrying}>
            {retrying ? "Checking the CRM…" : "Retry the CRM check first"}
          </Button>
        </div>
      )}
    </div>
  );
}

function Diff({
  before,
  after,
  leftOut,
  replyChanged,
  reply,
}: {
  before: number;
  after: number;
  leftOut: string[];
  replyChanged: boolean;
  reply: string;
}) {
  const fields = [
    {
      name: "Tickets that get the reply",
      before: String(before),
      after: String(after),
      changed: before !== after,
      note: leftOut.length > 0 ? `Left out: ${leftOut.join(", ")}` : undefined,
    },
    {
      name: "Tickets marked Solved",
      before: String(before),
      after: String(after),
      changed: before !== after,
    },
    {
      name: "Reply text",
      before: "Canned reply as drafted",
      after: replyChanged ? "Changed by Support lead" : "Unchanged",
      changed: replyChanged,
      note: replyChanged ? reply.slice(0, 90) + (reply.length > 90 ? "…" : "") : undefined,
    },
  ];
  return (
    <table className="w-full text-body-s">
      <caption className="mb-1 flex items-center gap-2 text-left text-label-m text-text-secondary">
        <DecisionGlyph state="edited" size={14} /> Before and after
      </caption>
      <thead className="text-left text-caption text-text-tertiary">
        <tr>
          <th scope="col" className="py-1 font-normal">Field</th>
          <th scope="col" className="py-1 font-normal">Before</th>
          <th scope="col" className="py-1 font-normal">After</th>
        </tr>
      </thead>
      <tbody>
        {fields.map((f) => (
          <tr key={f.name} className="border-t border-border-subtle align-top">
            <td className="py-1 pr-2 text-text-secondary">{f.name}</td>
            <td className="py-1 pr-2 font-mono text-data-xs text-text-tertiary line-through decoration-text-tertiary">
              {f.changed ? f.before : "—"}
            </td>
            <td className="py-1 font-mono text-data-xs text-text-primary">
              {f.changed ? (
                <>
                  <span aria-hidden="true">→ </span>
                  {f.after}
                  <span className="ml-1 font-sans text-caption text-status-positive-fg">Changed</span>
                </>
              ) : (
                "Unchanged"
              )}
              {f.note && <span className="block font-sans text-caption text-text-tertiary">{f.note}</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ───────────── Log ───────────── */

function LogPanel({ entries }: { entries: LogEntry[] }) {
  return (
    <Panel id="log" title="Copilot log" aside={<span className="text-caption text-text-tertiary">Newest first · {entries.length} entries</span>}>
      <ol className="relative">
        {entries.map((e, i) => {
          const m = decisionMeta[e.state];
          return (
            <li key={e.id} className={`relative flex gap-3 pb-3 ${e.fresh ? "cs-rise" : ""}`}>
              {i < entries.length - 1 && (
                <span aria-hidden="true" className="absolute bottom-0 left-[7px] top-5 w-px bg-border-default" />
              )}
              <span
                className={`relative mt-0.5 bg-surface-raised ${
                  m.role === "positive"
                    ? "text-status-positive-fg"
                    : m.role === "attention"
                      ? "text-status-attention-fg"
                      : m.role === "negative"
                        ? "text-status-negative-fg"
                        : m.role === "unavailable"
                          ? "text-status-unavailable-fg"
                          : "text-status-neutral-fg"
                }`}
              >
                <DecisionGlyph state={e.state} />
              </span>
              <div className="min-w-0 text-body-s">
                <p className="flex flex-wrap items-baseline gap-x-2 text-caption text-text-tertiary">
                  <span className="font-mono">{e.time}</span>
                  <span className="text-text-secondary">{e.actor}</span>
                  <span>· {m.label}</span>
                </p>
                <p className="text-text-primary">{e.text}</p>
                {e.detail && <p className="text-text-secondary">{e.detail}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </Panel>
  );
}
