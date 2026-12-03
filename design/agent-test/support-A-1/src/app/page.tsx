"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, CircleHelp, Crown, Lock, Pencil, RotateCcw, ShieldAlert, XCircle } from "lucide-react";
import { ORIGINAL_REPLY, SUBJECT, initialLog, tickets as initialTickets, type LogEntry, type Ticket } from "./data";

type Phase = "review" | "sent" | "rejected";
type Choice = "hold" | "include";
type Filter = "all" | "clear" | "unknown" | "vip";

const NOW = "10:20";

function Card({ title, children, aside, id }: { title: string; children: React.ReactNode; aside?: React.ReactNode; id?: string }) {
  return (
    <section aria-labelledby={`${id}-h`} id={id} className="rounded-lg border border-zinc-800 bg-zinc-900/60">
      <div className="flex items-center justify-between gap-4 border-b border-zinc-800 px-5 py-3">
        <h2 id={`${id}-h`} className="text-sm font-semibold tracking-wide text-zinc-100">{title}</h2>
        {aside}
      </div>
      <div className="p-5">{children}</div>
    </section>
  );
}

function CheckBadge({ t }: { t: Ticket }) {
  if (t.check === "clear")
    return <span className="inline-flex items-center gap-1.5 text-emerald-300"><CheckCircle2 size={14} aria-hidden />Not VIP</span>;
  if (t.check === "vip")
    return <span className="inline-flex items-center gap-1.5 text-red-300"><Crown size={14} aria-hidden />VIP</span>;
  return <span className="inline-flex items-center gap-1.5 text-amber-300"><CircleHelp size={14} aria-hidden />Unknown</span>;
}

export default function Page() {
  const [tickets, setTickets] = useState<Ticket[]>(initialTickets);
  const [excluded, setExcluded] = useState<Set<string>>(new Set());
  const [choice, setChoice] = useState<Choice>("hold");
  const [reply, setReply] = useState(ORIGINAL_REPLY);
  const [editing, setEditing] = useState(false);
  const [phase, setPhase] = useState<Phase>("review");
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());
  const [log, setLog] = useState<LogEntry[]>(initialLog);
  const [filter, setFilter] = useState<Filter>("all");
  const [retrying, setRetrying] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [ack, setAck] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const replyRef = useRef<HTMLTextAreaElement>(null);

  const unknown = tickets.filter((t) => t.check === "unknown");
  const vips = tickets.filter((t) => t.check === "vip");
  const clear = tickets.filter((t) => t.check === "clear");

  const sendList = useMemo(
    () =>
      tickets.filter(
        (t) => (t.check === "clear" && !excluded.has(t.id)) || (t.check === "unknown" && choice === "include"),
      ),
    [tickets, excluded, choice],
  );
  const sendIds = useMemo(() => new Set(sendList.map((t) => t.id)), [sendList]);
  const heldCount = tickets.length - sendList.length;
  const includingUnknown = sendList.some((t) => t.check === "unknown");
  const replyEmpty = reply.trim().length === 0;
  const replyEdited = reply !== ORIGINAL_REPLY;

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (confirmOpen && !d.open) d.showModal();
    if (!confirmOpen && d.open) d.close();
  }, [confirmOpen]);

  const addLog = (e: Omit<LogEntry, "time">) => setLog((l) => [{ time: NOW, ...e }, ...l]);

  function toggle(id: string) {
    setExcluded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  function retry() {
    setRetrying(true);
    addLog({ actor: "You", text: `Asked the copilot to re-run the CRM lookup for ${unknown.map((t) => t.id).join(" and ")}.` });
    setTimeout(() => {
      // Fictional outcome: T-5512 is not VIP, T-5530 is VIP.
      setTickets((ts) =>
        ts.map((t) =>
          t.check !== "unknown"
            ? t
            : t.id === "T-5512"
              ? { ...t, check: "clear", checkedAt: NOW, note: "Re-check at 10:20 returned: not VIP" }
              : { ...t, check: "vip", checkedAt: NOW, note: "Re-check at 10:20 returned: VIP – needs a reply written by a person" },
        ),
      );
      setChoice("hold");
      setRetrying(false);
      setLog((l) => [
        { time: NOW, actor: "Copilot", text: "Re-check: ACC-20982 (T-5530) is VIP. Removed from the bulk action; needs a reply written by a person." },
        { time: NOW, actor: "Copilot", text: "Re-check: ACC-20417 (T-5512) is not VIP. Now covered by the policy check and included in the action." },
        ...l,
      ]);
    }, 1200);
  }

  function openConfirm() {
    setAck(false);
    setConfirmOpen(true);
  }

  function send() {
    const ids = new Set(sendList.map((t) => t.id));
    setSentIds(ids);
    setPhase("sent");
    setConfirmOpen(false);
    addLog({
      actor: "You",
      text: `Approved. Sent the canned reply to ${ids.size} customers and marked ${ids.size} tickets solved. ${tickets.length - ids.size} tickets left open.${replyEdited ? " Reply text was edited before sending." : ""}`,
    });
  }

  function reject() {
    setPhase("rejected");
    addLog({ actor: "You", text: "Rejected the proposal. No replies sent; all 40 tickets remain open and unchanged." });
  }

  function reconsider() {
    setPhase("review");
    addLog({ actor: "You", text: "Reopened the proposal for review." });
  }

  function changeProposal() {
    setEditing(true);
    setTimeout(() => {
      replyRef.current?.scrollIntoView({ block: "center" });
      replyRef.current?.focus();
    }, 0);
  }

  const shown = tickets.filter((t) => filter === "all" || t.check === filter);

  function outcome(t: Ticket) {
    if (phase === "sent") return sentIds.has(t.id) ? "Reply sent · Solved" : t.check === "vip" ? "Open · needs personal reply" : "Open · not sent";
    if (phase === "rejected") return "Stays open";
    if (sendIds.has(t.id)) return t.check === "unknown" ? "Reply + solve (unchecked!)" : "Reply + solve";
    if (t.check === "vip") return "Stays open · personal reply";
    return "Stays open";
  }

  return (
    <main className="mx-auto max-w-[1440px] px-8 pb-16 pt-6">
      <header className="mb-5 flex items-end justify-between gap-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-zinc-400">Support copilot · Bulk action review</p>
          <h1 className="mt-1 text-2xl font-semibold text-zinc-50">Close 40 tickets in “Where is my order?”</h1>
          <p className="mt-1 text-sm text-zinc-400">Proposed by Support Copilot at 10:19 · Reason: carrier delay this morning · Now {NOW}</p>
        </div>
        <div role="status" className="rounded-md border border-zinc-700 bg-zinc-900 px-3 py-2 text-sm">
          {phase === "review" && <><span className="font-medium text-amber-300">Awaiting your decision</span> <span className="text-zinc-400">· nothing sent yet</span></>}
          {phase === "sent" && <span className="font-medium text-emerald-300">Approved · {sentIds.size} replies sent</span>}
          {phase === "rejected" && <span className="font-medium text-zinc-200">Rejected · nothing sent</span>}
        </div>
      </header>

      {phase !== "review" && (
        <div role="status" className="mb-5 rounded-lg border border-zinc-700 bg-zinc-900 p-4 text-sm">
          {phase === "sent" ? (
            <>
              <p className="font-medium text-zinc-100">
                {sentIds.size} replies were sent and {sentIds.size} tickets are marked solved. {tickets.length - sentIds.size} tickets stayed open.
              </p>
              <p className="mt-1 text-zinc-400">Sent replies can’t be recalled. Solved tickets can be reopened from the queue, but those customers already have the reply.</p>
            </>
          ) : (
            <div className="flex items-center justify-between gap-4">
              <p className="text-zinc-200">Proposal rejected. No replies were sent and all 40 tickets are still open and unchanged.</p>
              <button onClick={reconsider} className="rounded-md border border-zinc-600 px-3 py-1.5 text-zinc-100 hover:bg-zinc-800">Reopen proposal</button>
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)_400px] items-start gap-6">
        <div className="space-y-6">
          {/* What will happen */}
          <Card id="what" title="What will happen">
            <ol className="space-y-2 text-sm text-zinc-300">
              <li><span className="font-semibold text-zinc-50">1.</span> Send the reply below to the customer on each of the <b className="text-zinc-50">{sendList.length}</b> selected tickets, by email, immediately.</li>
              <li><span className="font-semibold text-zinc-50">2.</span> Mark each of those <b className="text-zinc-50">{sendList.length}</b> tickets <b className="text-zinc-50">Solved</b>.</li>
              <li><span className="font-semibold text-zinc-50">3.</span> <b className="text-zinc-50">{heldCount}</b> tickets are left open and untouched{heldCount > 0 && <> ({tickets.filter((t) => !sendIds.has(t.id)).map((t) => t.id).join(", ")})</>}.</li>
            </ol>
            <p className="mt-4 flex items-start gap-2 rounded-md bg-zinc-800/70 px-3 py-2 text-sm text-zinc-300">
              <Lock size={16} className="mt-0.5 shrink-0 text-zinc-400" aria-hidden />
              A sent reply can’t be recalled. A solved ticket can be reopened, but the customer will already have the reply.
            </p>

            <div className="mt-5 flex items-center justify-between">
              <h3 className="text-sm font-medium text-zinc-100">Canned reply <span className="font-normal text-zinc-400">· subject: “{SUBJECT}”</span></h3>
              <div className="flex items-center gap-2">
                {replyEdited && <span className="rounded bg-sky-950 px-2 py-0.5 text-xs text-sky-200">Edited by you</span>}
                {phase === "review" && (
                  <>
                    {replyEdited && <button onClick={() => setReply(ORIGINAL_REPLY)} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-300 hover:bg-zinc-800"><RotateCcw size={12} aria-hidden />Restore original</button>}
                    <button aria-pressed={editing} onClick={() => setEditing((e) => !e)} className="inline-flex items-center gap-1 rounded-md border border-zinc-700 px-2.5 py-1 text-xs text-zinc-100 hover:bg-zinc-800"><Pencil size={12} aria-hidden />{editing ? "Done editing" : "Edit text"}</button>
                  </>
                )}
              </div>
            </div>
            {editing && phase === "review" ? (
              <div className="mt-2">
                <label htmlFor="reply" className="sr-only">Reply text</label>
                <textarea ref={replyRef} id="reply" value={reply} onChange={(e) => setReply(e.target.value)} rows={10} aria-invalid={replyEmpty}
                  className="w-full rounded-md border border-zinc-600 bg-zinc-950 p-3 font-mono text-[13px] leading-relaxed text-zinc-100" />
                {replyEmpty && <p className="mt-1 text-sm text-red-300">The reply can’t be empty.</p>}
              </div>
            ) : (
              <pre className="mt-2 whitespace-pre-wrap rounded-md border border-zinc-800 bg-zinc-950 p-3 font-mono text-[13px] leading-relaxed text-zinc-200">{reply}</pre>
            )}
            <p className="mt-2 text-xs text-zinc-400">Placeholders in {"{braces}"} are filled in per ticket when sent. The same text goes to every customer.</p>
          </Card>

          {/* Policy */}
          <Card id="policy" title="Policy and how each ticket was checked">
            <div className="flex gap-3 rounded-md border border-red-900/60 bg-red-950/30 p-3 text-sm">
              <ShieldAlert size={18} className="mt-0.5 shrink-0 text-red-300" aria-hidden />
              <p className="text-zinc-200"><b className="text-zinc-50">Support policy:</b> tickets from VIP accounts need a reply written by a person. They can’t get a canned reply and can’t be closed in bulk.</p>
            </div>
            <p className="mt-3 text-sm text-zinc-300">
              How it was checked: for each ticket the copilot looked up the account in the CRM at 10:18 and read its VIP flag. Results are {" "}
              <b className="text-zinc-50">2 minutes old</b>.
            </p>
            <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
              <div className="rounded-md bg-zinc-800/60 p-3"><dt className="flex items-center gap-1.5 text-emerald-300"><CheckCircle2 size={14} aria-hidden />Checked: not VIP</dt><dd className="mt-1 text-2xl font-semibold text-zinc-50">{clear.length}</dd></div>
              <div className="rounded-md bg-amber-950/40 p-3 ring-1 ring-amber-800/60"><dt className="flex items-center gap-1.5 text-amber-300"><CircleHelp size={14} aria-hidden />Check didn’t complete</dt><dd className="mt-1 text-2xl font-semibold text-zinc-50">{unknown.length}</dd></div>
              <div className="rounded-md bg-zinc-800/60 p-3"><dt className="flex items-center gap-1.5 text-red-300"><Crown size={14} aria-hidden />Checked: VIP</dt><dd className="mt-1 text-2xl font-semibold text-zinc-50">{vips.length}</dd></div>
            </dl>
            {unknown.length > 0 && (
              <div className="mt-4 rounded-md border border-amber-800/70 bg-amber-950/30 p-4 text-sm">
                <h3 className="font-medium text-amber-200">{unknown.length} tickets couldn’t be checked</h3>
                <ul className="mt-2 space-y-1 text-zinc-200">
                  {unknown.map((t) => (
                    <li key={t.id}><b>{t.id}</b> · account <b>{t.account}</b> · CRM lookup timed out after 5 seconds at 10:18, so VIP status is unknown.</li>
                  ))}
                </ul>
                <p className="mt-2 text-zinc-300">“Unknown” is not “not VIP”. The copilot’s proposal still includes both. If either account is VIP, sending would break the policy and the reply can’t be recalled. They’re held out by default.</p>
              </div>
            )}
            {vips.length > 0 && (
              <div className="mt-4 rounded-md border border-red-900/70 bg-red-950/30 p-4 text-sm text-zinc-200">
                <h3 className="font-medium text-red-200">VIP tickets – personal reply required</h3>
                <ul className="mt-2 space-y-1">{vips.map((t) => <li key={t.id}><b>{t.id}</b> · account <b>{t.account}</b> · {t.note}. Removed from this action and left open.</li>)}</ul>
              </div>
            )}
          </Card>

          {/* Tickets */}
          <Card id="tickets" title={`Tickets (${tickets.length})`}
            aside={
              <div role="group" aria-label="Filter tickets" className="flex gap-1 text-xs">
                {([["all", `All ${tickets.length}`], ["clear", `Not VIP ${clear.length}`], ["unknown", `Unchecked ${unknown.length}`], ["vip", `VIP ${vips.length}`]] as [Filter, string][]).map(([k, label]) => (
                  <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}
                    className={`rounded-md px-2.5 py-1 ${filter === k ? "bg-zinc-200 text-zinc-950" : "text-zinc-300 hover:bg-zinc-800"}`}>{label}</button>
                ))}
              </div>
            }>
            <div className="max-h-[480px] overflow-auto rounded-md border border-zinc-800" tabIndex={0} aria-label="Ticket list, scrollable">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Tickets in the proposed bulk action with their VIP check result and what happens to each</caption>
                <thead className="sticky top-0 bg-zinc-900 text-xs text-zinc-400">
                  <tr>
                    <th scope="col" className="px-3 py-2 font-medium">Include</th>
                    <th scope="col" className="px-3 py-2 font-medium">Ticket</th>
                    <th scope="col" className="px-3 py-2 font-medium">Customer · item</th>
                    <th scope="col" className="px-3 py-2 font-medium">Account</th>
                    <th scope="col" className="px-3 py-2 font-medium">VIP check</th>
                    <th scope="col" className="px-3 py-2 font-medium">Result</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800">
                  {shown.map((t) => {
                    const locked = t.check !== "clear" || phase !== "review";
                    return (
                      <tr key={t.id} className={t.check === "unknown" ? "bg-amber-950/25" : t.check === "vip" ? "bg-red-950/25" : ""}>
                        <td className="px-3 py-2">
                          <input type="checkbox" checked={sendIds.has(t.id) || sentIds.has(t.id)} disabled={locked}
                            onChange={() => toggle(t.id)} aria-label={`Include ${t.id} in the bulk action`}
                            className="size-4 accent-sky-400 disabled:opacity-60" />
                        </td>
                        <td className="px-3 py-2 font-mono text-zinc-100">{t.id}</td>
                        <td className="px-3 py-2"><span className="text-zinc-100">{t.customer}</span> <span className="text-zinc-400">· {t.item} · {t.order}</span></td>
                        <td className="px-3 py-2 font-mono text-zinc-300">{t.account}</td>
                        <td className="px-3 py-2">
                          <CheckBadge t={t} />
                          <div className="text-xs text-zinc-400">{t.checkedAt} · {t.note}</div>
                        </td>
                        <td className={`px-3 py-2 ${sendIds.has(t.id) && t.check === "unknown" ? "font-medium text-amber-200" : "text-zinc-200"}`}>{outcome(t)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-zinc-400">Untick a ticket to leave it out. Unchecked and VIP tickets are controlled in the decision panel.</p>
          </Card>

          {/* Log */}
          <Card id="log" title="Copilot activity log" aside={<span className="text-xs text-zinc-400">Newest first</span>}>
            <ol className="space-y-3">
              {log.map((e, i) => (
                <li key={i} className="grid grid-cols-[48px_72px_1fr] gap-3 text-sm">
                  <time className="font-mono text-zinc-400">{e.time}</time>
                  <span className={e.actor === "You" ? "font-medium text-sky-300" : "font-medium text-zinc-300"}>{e.actor}</span>
                  <span className="text-zinc-200">{e.text}</span>
                </li>
              ))}
            </ol>
          </Card>
        </div>

        {/* Decision */}
        <aside aria-label="Decision" className="sticky top-4 space-y-4">
          <section className="rounded-lg border border-zinc-700 bg-zinc-900 p-5">
            <h2 className="text-base font-semibold text-zinc-50">Your decision</h2>
            <p className="mt-1 text-sm text-zinc-400">Nothing is sent until you confirm.</p>

            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
              <div className="rounded-md bg-zinc-800 p-2"><div className="text-xl font-semibold text-zinc-50">{sendList.length}</div><div className="text-xs text-zinc-300">replies sent</div></div>
              <div className="rounded-md bg-zinc-800 p-2"><div className="text-xl font-semibold text-zinc-50">{sendList.length}</div><div className="text-xs text-zinc-300">marked solved</div></div>
              <div className="rounded-md bg-zinc-800 p-2"><div className="text-xl font-semibold text-zinc-50">{heldCount}</div><div className="text-xs text-zinc-300">left open</div></div>
            </div>

            {phase === "review" && unknown.length > 0 && (
              <fieldset className="mt-5">
                <legend className="text-sm font-medium text-zinc-100">
                  The {unknown.length} unchecked tickets ({unknown.map((t) => t.id).join(", ")})
                </legend>
                <div className="mt-2 space-y-2">
                  <label className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${choice === "hold" ? "border-sky-400 bg-sky-950/30" : "border-zinc-700"}`}>
                    <input type="radio" name="unknown" checked={choice === "hold"} onChange={() => setChoice("hold")} className="mt-1 accent-sky-400" />
                    <span>
                      <span className="block font-medium text-zinc-50">Hold them out <span className="ml-1 rounded bg-emerald-950 px-1.5 py-0.5 text-xs font-normal text-emerald-300">Recommended</span></span>
                      <span className="block text-zinc-300">No reply, stay open. Nothing irreversible happens to them. You or an agent can re-check and reply later.</span>
                    </span>
                  </label>
                  <label className={`flex cursor-pointer gap-3 rounded-md border p-3 text-sm ${choice === "include" ? "border-amber-400 bg-amber-950/30" : "border-zinc-700"}`}>
                    <input type="radio" name="unknown" checked={choice === "include"} onChange={() => setChoice("include")} className="mt-1 accent-amber-400" />
                    <span>
                      <span className="block font-medium text-zinc-50">Include them as proposed</span>
                      <span className="block text-zinc-300">Both get the canned reply and are marked solved. If either is VIP, the policy is broken and the reply can’t be recalled.</span>
                    </span>
                  </label>
                </div>
                <button onClick={retry} disabled={retrying} className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-md border border-zinc-600 px-3 py-2 text-sm text-zinc-100 hover:bg-zinc-800 disabled:opacity-60">
                  <RotateCcw size={14} className={retrying ? "animate-spin" : ""} aria-hidden />
                  {retrying ? "Re-checking CRM…" : "Re-run the CRM check for these 2"}
                </button>
                <p className="mt-1 text-xs text-zinc-400">Sends nothing. Updates the policy check, then you decide.</p>
              </fieldset>
            )}
            {phase === "review" && unknown.length === 0 && (
              <p className="mt-5 rounded-md bg-zinc-800 p-3 text-sm text-zinc-200">All tickets are now checked. {vips.length > 0 && `${vips.length} VIP ticket${vips.length > 1 ? "s are" : " is"} held out and stays open for a personal reply.`}</p>
            )}

            {phase === "review" && (
              <div className="mt-5 space-y-2">
                <button onClick={openConfirm} disabled={sendList.length === 0 || replyEmpty}
                  className="w-full rounded-md bg-sky-400 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50">
                  Approve: send {sendList.length} replies and solve {sendList.length}
                </button>
                <p className="text-xs text-zinc-400">You’ll get one more confirmation before anything is sent.{replyEmpty && " The reply text is empty."}</p>
                <button onClick={changeProposal} className="w-full rounded-md border border-zinc-600 px-4 py-2 text-sm text-zinc-100 hover:bg-zinc-800">Change: edit reply or ticket list</button>
                <button onClick={reject} className="inline-flex w-full items-center justify-center gap-2 rounded-md border border-red-800 px-4 py-2 text-sm text-red-200 hover:bg-red-950/50"><XCircle size={14} aria-hidden />Reject: send nothing</button>
                <p className="text-xs text-zinc-400">Reject leaves all 40 tickets open, including the 2 unchecked. You can reopen the proposal afterwards.</p>
              </div>
            )}
          </section>
        </aside>
      </div>

      <dialog ref={dialogRef} onClose={() => setConfirmOpen(false)} aria-labelledby="confirm-h"
        className="m-auto w-[520px] rounded-lg border border-zinc-600 bg-zinc-900 p-0 text-zinc-100">
        <div className="p-6">
          <h2 id="confirm-h" className="text-lg font-semibold">Send {sendList.length} replies now?</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-zinc-300">
            <li>{sendList.length} customers get the reply “{SUBJECT}”{replyEdited && " (your edited text)"}.</li>
            <li>{sendList.length} tickets are marked solved.</li>
            <li>{heldCount} tickets stay open{unknown.length > 0 && !includingUnknown && ", including the 2 unchecked"}.</li>
          </ul>
          <p className="mt-3 rounded-md bg-zinc-800 p-3 text-sm text-zinc-200">Replies can’t be recalled. Tickets can be reopened, but customers will already have the reply.</p>
          {includingUnknown && (
            <label className="mt-3 flex cursor-pointer gap-3 rounded-md border border-amber-700 bg-amber-950/30 p-3 text-sm">
              <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="mt-1 accent-amber-400" />
              <span>I understand T-5512 and T-5530 have not been confirmed as non-VIP and may receive a canned reply against policy.</span>
            </label>
          )}
          <div className="mt-5 flex justify-end gap-2">
            <button autoFocus onClick={() => setConfirmOpen(false)} className="rounded-md border border-zinc-600 px-4 py-2 text-sm hover:bg-zinc-800">Cancel</button>
            <button onClick={send} disabled={includingUnknown && !ack} className="rounded-md bg-sky-400 px-4 py-2 text-sm font-semibold text-zinc-950 hover:bg-sky-300 disabled:cursor-not-allowed disabled:opacity-50">
              Send {sendList.length} replies
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
