"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  CircleCheck, CircleHelp, Crown, Info, LoaderCircle, RefreshCw, Send, ShieldCheck, TriangleAlert, Undo2, XCircle,
} from "lucide-react";
import { DEFAULT_REPLY, LogEntry, Ticket, initialLog, tickets } from "./data";

type Lookup = "ok" | "timeout" | "loading" | "notvip" | "vip";
type Choice = "asis" | "send" | "reject";
type Result = { kind: "sent"; ids: string[]; at: string } | { kind: "rejected"; at: string } | null;

const SUBJECT = "Delayed shipment – new delivery date";
const ACTION_TEXT = "Send the canned reply, then mark the ticket solved";

function fmt(sec: number) {
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return [h, m, s].map((n) => String(n).padStart(2, "0")).join(":");
}

const card = "rounded-xl border border-zinc-800 bg-zinc-900/60";
const btn =
  "inline-flex items-center justify-center gap-2 rounded-md px-3 py-1.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost = `${btn} border border-zinc-700 bg-zinc-800 text-zinc-100 hover:bg-zinc-700`;

export default function ReviewScreen() {
  const [lookups, setLookups] = useState<Record<string, Lookup>>({});
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [choice, setChoice] = useState<Choice>("send");
  const [reply, setReply] = useState(DEFAULT_REPLY);
  const [draft, setDraft] = useState<string | null>(null);
  const [result, setResult] = useState<Result>(null);
  const [log, setLog] = useState<LogEntry[]>(initialLog);
  const [clock, setClock] = useState(10 * 3600 + 20 * 60 + 12); // 10:20:12
  const [filter, setFilter] = useState<"all" | "cleared" | "unchecked">("all");
  const [query, setQuery] = useState("");
  const clockRef = useRef(clock);
  useEffect(() => { clockRef.current = clock; }, [clock]);
  const dialog = useRef<HTMLDialogElement>(null);
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const stateOf = (t: Ticket): Lookup => lookups[t.id] ?? t.check;
  const isCleared = (t: Ticket) => ["ok", "notvip"].includes(stateOf(t));
  const unknownList = tickets.filter((t) => ["timeout", "loading"].includes(stateOf(t)));
  const vipList = tickets.filter((t) => stateOf(t) === "vip");
  const clearedCount = tickets.length - unknownList.length - vipList.length;
  const flagged = tickets.filter((t) => !isCleared(t));
  const asisAllowed = flagged.length === 0;

  const sendIds = useMemo(() => {
    if (choice === "asis") return asisAllowed ? tickets.map((t) => t.id) : [];
    if (choice === "send") return tickets.filter((t) => isCleared(t) && !excluded.has(t.id)).map((t) => t.id);
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [choice, lookups, excluded, asisAllowed]);

  const done = result !== null;
  const now = fmt(clock);

  function addLog(actor: LogEntry["actor"], text: string, tone?: LogEntry["tone"], at = clock + 4) {
    setClock(at);
    setLog((l) => [...l, { time: fmt(at), actor, text, tone }]);
  }

  function retry(t: Ticket) {
    setLookups((l) => ({ ...l, [t.id]: "loading" }));
    addLog("Support lead", `Re-ran CRM lookup for ${t.account} (${t.id}).`);
    const id = window.setTimeout(() => {
      // Fictional outcome of the re-check: T-5512 is not VIP, T-5530 is VIP.
      const vip = t.id === "T-5530";
      setLookups((l) => ({ ...l, [t.id]: vip ? "vip" : "notvip" }));
      const at = clockRef.current + 3;
      setClock(at);
      setLog((l) => [
        ...l,
        {
          time: fmt(at),
          actor: "System",
          text: vip
            ? `CRM: ${t.account} (${t.id}) IS a VIP account. Excluded — it needs a reply written by a person.`
            : `CRM: ${t.account} (${t.id}) is not a VIP account. Now cleared for the bulk action.`,
          tone: vip ? "warn" : "ok",
        },
      ]);
    }, 1200);
    timers.current.push(id);
  }

  function toggle(id: string) {
    setExcluded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  function confirmSend() {
    dialog.current?.close();
    const ids = sendIds;
    const at = clock + 5;
    setResult({ kind: "sent", ids, at: fmt(at) });
    addLog(
      "Support lead",
      `Approved: sent “${SUBJECT}” to ${ids.length} tickets and marked them solved. ${tickets.length - ids.length} tickets left open and untouched.`,
      "ok",
      at,
    );
  }

  function doReject() {
    const at = clock + 3;
    setResult({ kind: "rejected", at: fmt(at) });
    addLog("Support lead", "Rejected the proposal. Nothing was sent; all 40 tickets remain open.", undefined, at);
  }

  function saveReply() {
    if (draft === null) return;
    const changed = draft.trim() !== reply.trim();
    if (changed) {
      setReply(draft);
      addLog("Support lead", "Edited the canned reply text for this bulk action.");
    }
    setDraft(null);
  }

  /** What the ticket's row says will happen/happened. */
  function outcome(t: Ticket): { text: string; kind: "go" | "hold" | "none" | "done" } {
    const s = stateOf(t);
    if (result?.kind === "sent")
      return result.ids.includes(t.id)
        ? { text: `Replied and solved ${result.at}`, kind: "done" }
        : { text: "Open — untouched", kind: "hold" };
    if (result?.kind === "rejected") return { text: "Open — untouched", kind: "none" };
    if (choice === "reject") return { text: "No change", kind: "none" };
    if (sendIds.includes(t.id)) return { text: "Reply + mark solved", kind: "go" };
    if (s === "vip") return { text: "Held — needs personal reply", kind: "hold" };
    if (!isCleared(t)) return { text: "Held — check incomplete", kind: "hold" };
    return { text: "Held — you deselected it", kind: "hold" };
  }

  const visible = tickets.filter((t) => {
    if (filter === "cleared" && !isCleared(t)) return false;
    if (filter === "unchecked" && isCleared(t)) return false;
    const q = query.trim().toLowerCase();
    return !q || [t.id, t.customer, t.account, t.order, t.item].some((v) => v.toLowerCase().includes(q));
  });

  const heldN = tickets.length - sendIds.length;
  const status =
    result?.kind === "sent"
      ? `Done. ${result.ids.length} replies sent, ${result.ids.length} tickets solved, ${tickets.length - result.ids.length} left open.`
      : result?.kind === "rejected"
        ? "Proposal rejected. Nothing was sent."
        : "Waiting for your decision. Nothing has been sent yet.";

  return (
    <div className="min-h-screen">
      <header className="border-b border-zinc-800 bg-zinc-900/50">
        <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-6 px-8 py-4">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-400">Support copilot · Bulk action review</p>
            <h1 className="mt-1 text-xl font-semibold text-zinc-50">
              Close 40 tickets in “Where is my order?” with a canned reply
            </h1>
          </div>
          <dl className="flex items-center gap-6 text-sm">
            <div>
              <dt className="text-zinc-400">Proposed by</dt>
              <dd className="text-zinc-100">Support copilot, 10:18</dd>
            </div>
            <div>
              <dt className="text-zinc-400">Now</dt>
              <dd className="font-mono text-zinc-100">{now}</dd>
            </div>
          </dl>
        </div>
      </header>

      <main className="mx-auto max-w-[1400px] px-8 py-6">
        {/* Status banner */}
        <div
          role="status"
          className={`mb-6 flex items-start gap-3 rounded-xl border px-4 py-3 ${
            done ? "border-emerald-800 bg-emerald-950/40" : "border-amber-700/70 bg-amber-950/40"
          }`}
        >
          {done ? (
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-300" aria-hidden />
          ) : (
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-amber-300" aria-hidden />
          )}
          <div className="text-sm">
            <p className="font-semibold text-zinc-50">{status}</p>
            {!done && (
              <p className="mt-0.5 text-zinc-300">
                {flagged.length === 0
                  ? "All 40 accounts have been checked and none is VIP."
                  : `${flagged.length} of the 40 tickets haven't passed the VIP check (${flagged
                      .map((t) => t.id)
                      .join(", ")}), but the copilot's proposal still includes them. Sent replies can't be recalled.`}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)_448px] items-start gap-6">
          {/* LEFT */}
          <div className="space-y-6">
            {/* What will happen */}
            <section aria-labelledby="h-what" className={`${card} p-5`}>
              <h2 id="h-what" className="text-base font-semibold text-zinc-50">What the copilot proposes</h2>
              <div className="mt-3 grid grid-cols-3 gap-3 text-sm">
                <Fact label="Tickets" value="40 open tickets" sub="Queue: Where is my order?" />
                <Fact label="Reply" value="Same canned reply to each" sub={`Template: ${SUBJECT}`} />
                <Fact label="Then" value="Mark each ticket solved" sub="Customer gets the reply first" />
              </div>

              <div className="mt-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-medium text-zinc-200">Reply text (sent identically; tokens are filled per ticket)</h3>
                  {draft === null && (
                    <button className={btnGhost} onClick={() => setDraft(reply)} disabled={done}>
                      Edit text
                    </button>
                  )}
                </div>
                {draft === null ? (
                  <div className="mt-2 rounded-lg border border-zinc-800 bg-zinc-950 p-4 text-sm leading-relaxed">
                    <p className="mb-2 text-zinc-400">Subject: <span className="text-zinc-100">{SUBJECT}</span></p>
                    <p className="whitespace-pre-wrap text-zinc-200">
                      {reply.split(/(\{[a-z_]+\})/).map((p, i) =>
                        /^\{[a-z_]+\}$/.test(p) ? (
                          <code key={i} className="rounded bg-sky-950 px-1 py-0.5 font-mono text-[0.85em] text-sky-200">{p}</code>
                        ) : (
                          <span key={i}>{p}</span>
                        ),
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="mt-2">
                    <label htmlFor="reply-edit" className="sr-only">Reply text</label>
                    <textarea
                      id="reply-edit"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      rows={9}
                      className="w-full rounded-lg border border-zinc-600 bg-zinc-950 p-3 font-mono text-sm text-zinc-100"
                    />
                    <div className="mt-2 flex items-center gap-2">
                      <button className={`${btn} bg-sky-400 text-zinc-950 hover:bg-sky-300`} onClick={saveReply}>Save text</button>
                      <button className={btnGhost} onClick={() => setDraft(null)}>Cancel</button>
                      <span className="text-xs text-zinc-400">Keep the {"{tokens}"} so each reply is filled per ticket.</span>
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Policy */}
            <section aria-labelledby="h-policy" className={`${card} p-5`}>
              <h2 id="h-policy" className="text-base font-semibold text-zinc-50">Policy and how each ticket was checked</h2>
              <div className="mt-3 flex gap-3 rounded-lg border border-zinc-700 bg-zinc-950 p-4 text-sm">
                <Crown className="mt-0.5 size-5 shrink-0 text-zinc-300" aria-hidden />
                <div>
                  <p className="font-medium text-zinc-100">Tickets from VIP accounts need a reply written by a person.</p>
                  <p className="mt-1 text-zinc-300">
                    They can’t get a canned reply and can’t be closed in bulk. To apply this, the copilot looked up each
                    ticket’s account in the CRM at 10:18 and read its VIP status. Results are from 10:18; it’s now 10:20.
                  </p>
                </div>
              </div>

              <ul className="mt-4 grid grid-cols-3 gap-3 text-sm" aria-label="Check results">
                <Stat icon={<ShieldCheck className="size-4 text-emerald-300" aria-hidden />} n={clearedCount} label="Checked, not VIP" tone="emerald" />
                <Stat icon={<CircleHelp className="size-4 text-amber-300" aria-hidden />} n={unknownList.length} label="Check didn’t complete" tone="amber" />
                <Stat icon={<Crown className="size-4 text-rose-300" aria-hidden />} n={vipList.length} label="VIP, needs a person" tone="rose" />
              </ul>

              <h3 className="mt-5 text-sm font-medium text-zinc-200">Tickets whose check needs attention</h3>
              <ul className="mt-2 space-y-3">
                {tickets.filter((t) => t.check === "timeout").map((t) => {
                  const s = stateOf(t);
                  return (
                    <li key={t.id} className={`rounded-lg border p-4 text-sm ${s === "vip" ? "border-rose-800 bg-rose-950/30" : s === "notvip" ? "border-emerald-800 bg-emerald-950/20" : "border-amber-700/70 bg-amber-950/30"}`}>
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <p className="font-medium text-zinc-50">
                            <span className="font-mono">{t.id}</span> · {t.customer} · <span className="font-mono">{t.account}</span>
                          </p>
                          <p className="mt-1 text-zinc-200">
                            {s === "timeout" && (
                              <>
                                <strong className="font-semibold text-amber-200">VIP status unknown.</strong> The CRM lookup at 10:18 timed out after 5 seconds, so
                                the copilot got no answer. “No answer” is not the same as “not VIP”.
                              </>
                            )}
                            {s === "loading" && "Re-running the CRM lookup…"}
                            {s === "notvip" && (<><strong className="font-semibold text-emerald-200">Re-check passed: not VIP.</strong> Cleared for the bulk action.</>)}
                            {s === "vip" && (<><strong className="font-semibold text-rose-200">Re-check found a VIP account.</strong> Needs a reply written by a person; excluded from any bulk action.</>)}
                          </p>
                        </div>
                        {(s === "timeout" || s === "loading") && (
                          <button className={`${btnGhost} shrink-0`} disabled={s === "loading" || done} onClick={() => retry(t)}>
                            {s === "loading" ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <RefreshCw className="size-4" aria-hidden />}
                            {s === "loading" ? "Checking…" : "Re-run CRM check"}
                          </button>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Tickets */}
            <section aria-labelledby="h-tickets" className={`${card} p-5`}>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <h2 id="h-tickets" className="text-base font-semibold text-zinc-50">All 40 tickets</h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {done ? "Final outcome per ticket." : "The last column shows what happens to each ticket under the choice you’ve selected."}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <div role="group" aria-label="Filter tickets" className="flex overflow-hidden rounded-md border border-zinc-700 text-sm">
                    {([["all", `All ${tickets.length}`], ["cleared", `Checked ${clearedCount}`], ["unchecked", `Needs attention ${tickets.length - clearedCount}`]] as const).map(([k, l]) => (
                      <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
                        className={`px-3 py-1.5 ${filter === k ? "bg-zinc-100 text-zinc-950" : "bg-zinc-900 text-zinc-300 hover:bg-zinc-800"}`}>{l}</button>
                    ))}
                  </div>
                  <label className="sr-only" htmlFor="q">Search tickets</label>
                  <input id="q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search ticket, name, account"
                    className="w-56 rounded-md border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-sm text-zinc-100 placeholder:text-zinc-500" />
                </div>
              </div>

              {choice === "send" && !done && (
                <div className="mt-3 flex items-center gap-2 text-sm">
                  <button className={btnGhost} onClick={() => setExcluded(new Set())}>Include all checked</button>
                  <button className={btnGhost} onClick={() => setExcluded(new Set(tickets.filter(isCleared).map((t) => t.id)))}>Exclude all</button>
                  <span className="text-zinc-400">Untick a row to keep that ticket out of the send.</span>
                </div>
              )}

              <div tabIndex={0} role="region" aria-label="Ticket list, scrollable"
                className="mt-3 max-h-[540px] overflow-auto rounded-lg border border-zinc-800">
                <table className="w-full border-collapse text-left text-sm">
                  <thead className="sticky top-0 z-10 bg-zinc-900 text-xs uppercase tracking-wide text-zinc-400">
                    <tr>
                      <th scope="col" className="w-10 px-3 py-2"><span className="sr-only">Include</span></th>
                      <th scope="col" className="px-3 py-2 font-medium">Ticket</th>
                      <th scope="col" className="px-3 py-2 font-medium">Customer</th>
                      <th scope="col" className="px-3 py-2 font-medium">Account</th>
                      <th scope="col" className="px-3 py-2 font-medium">Order · item</th>
                      <th scope="col" className="px-3 py-2 font-medium">VIP check</th>
                      <th scope="col" className="px-3 py-2 font-medium">{done ? "Outcome" : "Under current choice"}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800">
                    {visible.length === 0 && (
                      <tr><td colSpan={7} className="px-3 py-6 text-center text-zinc-400">No tickets match.</td></tr>
                    )}
                    {visible.map((t) => {
                      const s = stateOf(t);
                      const o = outcome(t);
                      const canToggle = choice === "send" && !done && isCleared(t);
                      return (
                        <tr key={t.id} className={isCleared(t) ? "" : "bg-amber-950/20"}>
                          <td className="px-3 py-2">
                            <input type="checkbox" className="size-4 accent-sky-400"
                              aria-label={`Include ${t.id} in send`}
                              checked={choice === "asis" ? true : isCleared(t) && !excluded.has(t.id) && choice === "send"}
                              disabled={!canToggle} onChange={() => toggle(t.id)} />
                          </td>
                          <td className="px-3 py-2 font-mono text-zinc-100">{t.id}</td>
                          <td className="px-3 py-2 text-zinc-200">{t.customer}</td>
                          <td className="px-3 py-2 font-mono text-zinc-300">{t.account}</td>
                          <td className="px-3 py-2 text-zinc-300"><span className="font-mono">{t.order}</span> · {t.item}</td>
                          <td className="px-3 py-2">
                            {s === "ok" && <Pill tone="emerald" icon={<CircleCheck className="size-3.5" aria-hidden />}>Not VIP · 10:18</Pill>}
                            {s === "notvip" && <Pill tone="emerald" icon={<CircleCheck className="size-3.5" aria-hidden />}>Not VIP · re-checked</Pill>}
                            {s === "vip" && <Pill tone="rose" icon={<Crown className="size-3.5" aria-hidden />}>VIP</Pill>}
                            {s === "timeout" && <Pill tone="amber" icon={<CircleHelp className="size-3.5" aria-hidden />}>Unknown · timed out</Pill>}
                            {s === "loading" && <Pill tone="amber" icon={<LoaderCircle className="size-3.5 animate-spin" aria-hidden />}>Checking…</Pill>}
                          </td>
                          <td className="px-3 py-2">
                            <span className={o.kind === "go" || o.kind === "done" ? "text-sky-200" : o.kind === "hold" ? "text-amber-200" : "text-zinc-400"}>{o.text}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-2 text-xs text-zinc-400">Showing {visible.length} of {tickets.length}.</p>
            </section>
          </div>

          {/* RIGHT */}
          <div className="space-y-6">
            <section aria-labelledby="h-decide" className={`${card} p-5`}>
              <h2 id="h-decide" className="text-base font-semibold text-zinc-50">Your decision</h2>

              {!done ? (
                <>
                  <fieldset className="mt-3 space-y-3">
                    <legend className="sr-only">Choose what happens to the bulk action</legend>

                    <Option id="o-asis" checked={choice === "asis"} disabled={!asisAllowed} onSelect={() => setChoice("asis")}
                      title="Approve as proposed" sub={`Send to all 40 and mark all solved`}
                      blocked={!asisAllowed ? `Not available: ${flagged.length} ticket${flagged.length > 1 ? "s haven’t" : " hasn’t"} passed the VIP check.` : undefined}>
                      <Line k={`${clearedCount} checked`} v="Reply sent, ticket solved." />
                      {flagged.map((t) => (
                        <Line key={t.id} k={t.id} warn
                          v={stateOf(t) === "vip" ? "VIP: would get a canned reply and be closed. Breaks policy." : "Would get the canned reply and be solved without a VIP check. If VIP, this breaks policy and can’t be recalled."} />
                      ))}
                    </Option>

                    <Option id="o-send" checked={choice === "send"} onSelect={() => setChoice("send")}
                      title={`Change: send only to checked tickets (${sendIds.length})`}
                      sub="Recommended. Tickets not cleared by the policy check are left out."
                      recommended>
                      <Line k={`${sendIds.length} selected`} v="Reply sent, ticket solved." />
                      {tickets.filter((t) => t.check === "timeout").map((t) => (
                        <Line key={t.id} k={t.id} warn={!isCleared(t)}
                          v={stateOf(t) === "vip"
                            ? "VIP: stays open, no reply sent. Needs a reply written by a person."
                            : !isCleared(t)
                              ? "Stays open, no reply sent. Re-run the CRM check or write to them yourself."
                              : excluded.has(t.id) ? "Cleared, but you left it out: stays open." : "Cleared: reply sent, ticket solved."} />
                      ))}
                      {excluded.size > 0 && <Line k={`${excluded.size} you unticked`} v="Stay open, no reply sent." />}
                    </Option>

                    <Option id="o-reject" checked={choice === "reject"} onSelect={() => setChoice("reject")}
                      title="Reject" sub="Send nothing. All 40 tickets stay open.">
                      {tickets.filter((t) => t.check === "timeout").map((t) => (
                        <Line key={t.id} k={t.id} v="Stays open, untouched. Nobody is contacted." />
                      ))}
                      <Line k="Other 38" v="Stay open, untouched." />
                    </Option>
                  </fieldset>

                  <div className="mt-4 rounded-lg border border-zinc-700 bg-zinc-950 p-3 text-sm text-zinc-300">
                    <p className="flex gap-2"><Info className="mt-0.5 size-4 shrink-0 text-sky-300" aria-hidden />
                      <span>A sent reply can’t be recalled. A solved ticket can be reopened, but the customer will already have the reply.</span></p>
                  </div>

                  {choice === "reject" ? (
                    <button className={`${btn} mt-4 w-full bg-zinc-100 py-2.5 text-zinc-950 hover:bg-white`} onClick={doReject}>
                      <XCircle className="size-4" aria-hidden /> Reject proposal
                    </button>
                  ) : (
                    <button className={`${btn} mt-4 w-full bg-sky-400 py-2.5 text-zinc-950 hover:bg-sky-300`}
                      disabled={sendIds.length === 0} onClick={() => dialog.current?.showModal()}>
                      <Send className="size-4" aria-hidden /> Review and send {sendIds.length} {sendIds.length === 1 ? "reply" : "replies"}…
                    </button>
                  )}
                  <p className="mt-2 text-center text-xs text-zinc-400">Nothing is sent until you confirm in the next step.</p>
                </>
              ) : (
                <div className="mt-3 space-y-3 text-sm">
                  {result.kind === "sent" ? (
                    <>
                      <p className="text-zinc-200"><strong className="text-zinc-50">{result.ids.length}</strong> replies were sent and those tickets marked solved at {result.at}. These replies can’t be recalled.</p>
                      <p className="flex gap-2 text-zinc-300"><Undo2 className="mt-0.5 size-4 shrink-0" aria-hidden /> Solved tickets can be reopened if needed; the customer keeps the reply.</p>
                      {heldN > 0 && (
                        <p className="rounded-lg border border-amber-700/70 bg-amber-950/30 p-3 text-amber-100">
                          {heldN} ticket{heldN > 1 ? "s" : ""} left open and untouched: {tickets.filter((t) => !result.ids.includes(t.id)).map((t) => t.id).join(", ")}. {vipList.length ? "VIP tickets need a reply written by a person." : "Their VIP check is still incomplete."}
                        </p>
                      )}
                    </>
                  ) : (
                    <p className="text-zinc-200">You rejected the proposal at {result.at}. Nothing was sent and all 40 tickets are still open.</p>
                  )}
                </div>
              )}
            </section>

            <section aria-labelledby="h-log" className={`${card} p-5`}>
              <h2 id="h-log" className="text-base font-semibold text-zinc-50">Activity log</h2>
              <p className="mt-1 text-sm text-zinc-400">What the copilot and you have done so far.</p>
              <ol className="mt-3 max-h-[460px] space-y-3 overflow-auto pr-1" tabIndex={0} aria-label="Activity log entries">
                {log.map((e, i) => (
                  <li key={i} className="grid grid-cols-[64px_1fr] gap-3 text-sm">
                    <time className="pt-0.5 font-mono text-xs text-zinc-400">{e.time}</time>
                    <div>
                      <p className="text-xs font-medium text-zinc-400">{e.actor}</p>
                      <p className={e.tone === "warn" ? "text-amber-200" : e.tone === "ok" ? "text-emerald-200" : "text-zinc-200"}>
                        {e.tone === "warn" && <span className="sr-only">Warning: </span>}{e.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </main>

      {/* Confirm dialog */}
      <dialog ref={dialog} aria-labelledby="d-title"
        className="m-auto w-[560px] max-w-[92vw] rounded-xl border border-zinc-700 bg-zinc-900 p-0 text-zinc-200 backdrop:bg-black/70">
        <div className="p-6">
          <h2 id="d-title" className="text-lg font-semibold text-zinc-50">Send {sendIds.length} replies and mark them solved?</h2>
          <ul className="mt-4 space-y-2 text-sm">
            <li>• <strong className="text-zinc-50">{sendIds.length}</strong> customers receive “{SUBJECT}”, then their tickets are marked solved.</li>
            <li>• <strong className="text-zinc-50">{heldN}</strong> tickets stay open, untouched{heldN > 0 && <>: <span className="font-mono">{tickets.filter((t) => !sendIds.includes(t.id)).map((t) => t.id).slice(0, 6).join(", ")}{heldN > 6 ? ", …" : ""}</span></>}.</li>
            {flagged.length > 0 && choice === "asis" && (
              <li className="text-amber-200">• This includes tickets with no completed VIP check.</li>
            )}
          </ul>
          <p className="mt-4 rounded-lg border border-amber-700/70 bg-amber-950/30 p-3 text-sm text-amber-100">
            Replies can’t be recalled. Tickets can be reopened afterwards, but customers will already have the reply.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <button autoFocus className={btnGhost} onClick={() => dialog.current?.close()}>Cancel — go back</button>
            <button className={`${btn} bg-sky-400 text-zinc-950 hover:bg-sky-300`} onClick={confirmSend}>
              <Send className="size-4" aria-hidden /> Send {sendIds.length} replies
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-3">
      <p className="text-xs uppercase tracking-wide text-zinc-400">{label}</p>
      <p className="mt-1 font-medium text-zinc-50">{value}</p>
      <p className="mt-0.5 text-zinc-400">{sub}</p>
    </div>
  );
}

const tones = {
  emerald: "border-emerald-800 bg-emerald-950/40 text-emerald-100",
  amber: "border-amber-700/70 bg-amber-950/40 text-amber-100",
  rose: "border-rose-800 bg-rose-950/40 text-rose-100",
};

function Stat({ icon, n, label, tone }: { icon: React.ReactNode; n: number; label: string; tone: keyof typeof tones }) {
  return (
    <li className={`flex items-center gap-3 rounded-lg border p-3 ${tones[tone]}`}>
      {icon}
      <span className="text-2xl font-semibold tabular-nums">{n}</span>
      <span>{label}</span>
    </li>
  );
}

function Pill({ tone, icon, children }: { tone: keyof typeof tones; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-xs ${tones[tone]}`}>
      {icon}{children}
    </span>
  );
}

function Option(props: {
  id: string; checked: boolean; disabled?: boolean; onSelect: () => void; title: string; sub: string;
  blocked?: string; recommended?: boolean; children: React.ReactNode;
}) {
  const { id, checked, disabled, onSelect, title, sub, blocked, recommended, children } = props;
  return (
    <label htmlFor={id}
      className={`block rounded-lg border p-3 ${disabled ? "cursor-not-allowed border-zinc-800 opacity-80" : "cursor-pointer"} ${checked ? "border-sky-400 bg-sky-950/30" : "border-zinc-700 hover:border-zinc-500"} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-sky-300`}>
      <div className="flex items-start gap-3">
        <input id={id} type="radio" name="choice" className="mt-1 size-4 accent-sky-400" checked={checked} disabled={disabled} onChange={onSelect} />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium text-zinc-50">
            {title}{recommended && <span className="ml-2 rounded bg-sky-900 px-1.5 py-0.5 text-xs font-medium text-sky-100">Recommended</span>}
          </p>
          <p className="text-zinc-400">{sub}</p>
          {blocked && <p className="mt-1 font-medium text-amber-200">{blocked}</p>}
          <div className="mt-2 space-y-1 border-t border-zinc-800 pt-2">{children}</div>
        </div>
      </div>
    </label>
  );
}

function Line({ k, v, warn }: { k: string; v: string; warn?: boolean }) {
  return (
    <p className={`grid grid-cols-[84px_1fr] gap-2 text-[13px] ${warn ? "text-amber-200" : "text-zinc-300"}`}>
      <span className="font-mono text-zinc-400">{k}</span><span>{v}</span>
    </p>
  );
}
