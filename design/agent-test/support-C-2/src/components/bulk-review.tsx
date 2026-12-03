"use client";

import * as React from "react";
import { person } from "@/lib/decision";
import { MACRO_BODY, MACRO_NAME, TICKETS, type Crm, type Ticket } from "@/lib/tickets";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { ExplanationCard } from "@/components/ui/explanation-card";
import { MetricTile } from "@/components/ui/metric-tile";
import { ReviewPanel } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { Tab, Tabs, TabsList, TabsPanel } from "@/components/ui/tabs";

const LEAD = person("Priya Nair");
const QUEUE = "Where is my order?";
const TOTAL = TICKETS.length;

type Phase = "review" | "approved" | "executed" | "rejected";

const INITIAL_LOG: TimelineEntry[] = [
  { id: "l1", state: "executed", summary: "tickets.search · queue “Where is my order?” returned 40 open tickets in 310 ms", actor: "Support copilot", time: "10:14:07" },
  { id: "l2", state: "executed", summary: "crm.get_account · 38 accounts returned VIP = No", actor: "Support copilot", time: "10:18:03" },
  {
    id: "l3", kind: "grouped", state: "unavailable", range: "T-5512, T-5530", actor: "Support copilot", time: "10:18:09",
    entries: [
      { id: "l3a", state: "unavailable", summary: "T-5512 · ACC-20417 · crm.get_account timed out after 5 s", actor: "Support copilot", time: "10:18:08" },
      { id: "l3b", state: "unavailable", summary: "T-5530 · ACC-20982 · crm.get_account timed out after 5 s", actor: "Support copilot", time: "10:18:09" },
    ],
  },
  { id: "l4", state: "proposed", summary: "tickets.bulk_reply_and_solve · 40 tickets · macro “Delayed shipment – new delivery date” · set status solved", actor: "Support copilot", time: "10:19:41" },
  { id: "l5", state: "needs-review", summary: "Support policy · VIP replies are written by a person · 2 of 40 tickets not checked", actor: "Support policy", time: "10:19:41" },
];

function formatIds(ids: string[]) {
  const rows: string[] = [];
  for (let i = 0; i < ids.length; i += 5) rows.push("    " + ids.slice(i, i + 5).map((x) => `"${x}"`).join(", "));
  return `{\n  "ticket_ids": [\n${rows.join(",\n")}\n  ],\n  "reply_macro": "${MACRO_NAME}",\n  "set_status": "solved"\n}`;
}

const list = (ids: string[]) => ids.join(" and ");

export function BulkReview() {
  const startedAt = React.useRef<number | null>(null);
  const clock = () => {
    if (startedAt.current === null) startedAt.current = Date.now();
    const s = 20 * 60 + Math.floor((Date.now() - startedAt.current) / 1000);
    return `10:${String(Math.floor(s / 60) % 60).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  };
  React.useEffect(() => { startedAt.current = Date.now(); }, []);

  const [phase, setPhase] = React.useState<Phase>("review");
  const [crm, setCrm] = React.useState<Record<string, { crm: Crm; at: string }>>({});
  const [excluded, setExcluded] = React.useState<string[]>([]);
  const [edited, setEdited] = React.useState(false);
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [signedAt, setSignedAt] = React.useState("");
  const [rejectReason, setRejectReason] = React.useState("");
  const [sentCount, setSentCount] = React.useState<number | null>(null);
  const [tab, setTab] = React.useState("all");
  const [lastId, setLastId] = React.useState<string | undefined>();

  const add = (e: TimelineEntry) => { setLog((l) => [...l, e]); setLastId(e.id); };

  const tickets: Ticket[] = TICKETS.map((t) => (crm[t.id] ? { ...t, crm: crm[t.id].crm } : t));
  const inScope = tickets.filter((t) => !excluded.includes(t.id));
  const unknown = inScope.filter((t) => t.crm === "unknown");
  const vip = inScope.filter((t) => t.crm === "vip");
  const blockers = [...unknown, ...vip];
  const blockerIds = blockers.map((t) => t.id);
  const allUnknown = tickets.filter((t) => t.crm === "unknown");
  const retried = Object.keys(crm).length > 0;
  const n = inScope.length;
  const checkedOk = inScope.filter((t) => t.crm === "not-vip").length;

  const approveUnavailable = blockers.length
    ? [
        unknown.length ? `${list(unknown.map((t) => t.id))} ${unknown.length === 1 ? "has" : "have"} no VIP check result, so ${unknown.length === 1 ? "its" : "their"} VIP status is unknown.` : "",
        vip.length ? `${list(vip.map((t) => t.id))} ${vip.length === 1 ? "is a VIP account" : "are VIP accounts"}; policy requires a reply written by a person and no bulk close.` : "",
        "Approve would send them a canned reply that can't be recalled. Use Edit before running to remove them from this action.",
      ].filter(Boolean).join(" ")
    : undefined;

  /* ---- actions ---- */
  const retry = () => {
    const at = clock();
    setCrm({ "T-5512": { crm: "not-vip", at }, "T-5530": { crm: "vip", at } });
    setLog((l) => [
      ...l,
      { id: `r1-${at}`, state: "executed", summary: "T-5512 · ACC-20417 · crm.get_account retry returned VIP = No in 640 ms", actor: "Support copilot", time: at },
      { id: `r2-${at}`, state: "needs-review", summary: "T-5530 · ACC-20982 · retry returned VIP = Yes · Support policy needs a reply written by a person", actor: "Support policy", time: at },
    ]);
  };

  const edit = () => {
    const at = clock();
    setExcluded(blockerIds);
    setEdited(true);
    add({
      id: `e-${at}`, kind: "countersigned", state: "edited", signedBy: LEAD, time: at,
      summary: `Removed ${list(blockerIds)} from the action: ${TOTAL} → ${TOTAL - blockerIds.length} tickets. They stay open.`,
    });
  };

  const undoEdit = () => {
    const at = clock();
    setExcluded([]);
    setEdited(false);
    add({ id: `u-${at}`, state: "proposed", summary: `Edit undone by ${LEAD.name} · proposal restored to all ${TOTAL} tickets`, actor: LEAD.name, time: at });
  };

  const approve = () => {
    const at = clock();
    setSignedAt(at);
    setPhase("approved");
    add({ id: `a-${at}`, kind: "countersigned", state: edited ? "edited" : "approved", signedBy: LEAD, time: at, summary: `${n} tickets · canned reply, then solved. Runs in 5 s; cancellable until it runs.` });
  };

  const cancel = () => {
    const at = clock();
    setPhase("review");
    add({ id: `c-${at}`, state: "held", summary: "Approval cancelled before it ran. Nothing was sent.", actor: LEAD.name, time: at });
  };

  const run = () => {
    const at = clock();
    setPhase("executed");
    setSentCount(n);
    add({ id: `x-${at}`, state: "executed", summary: `tickets.bulk_reply_and_solve · ${n} replies sent, ${n} tickets solved in 2.1 s`, actor: "Support copilot", time: at });
  };

  const reject = (reason: string) => {
    const at = clock();
    setRejectReason(reason);
    setPhase("rejected");
    add({ id: `j-${at}`, state: "rejected", summary: `Bulk close of ${n} tickets rejected${reason ? `: ${reason}` : ""}. Nothing was sent; all ${TOTAL} tickets stay open.`, actor: LEAD.name, time: at });
  };

  /* ---- table ---- */
  const after = (t: Ticket) => {
    const incl = !excluded.includes(t.id);
    if (phase === "rejected") return "Unchanged · open";
    if (phase === "executed") return incl ? "Replied · Solved" : "Unchanged · open";
    return incl ? "Reply, then Solved" : "Stays open";
  };
  const columns: Column<Ticket>[] = [
    { key: "id", header: "Ticket", kind: "mono", width: 84, value: (t) => t.id },
    { key: "account", header: "Account", kind: "mono", width: 112, value: (t) => t.account },
    { key: "customer", header: "Customer", value: (t) => t.customer },
    { key: "order", header: "Order", kind: "mono", width: 80, value: (t) => t.order },
    {
      key: "crm", header: "VIP check", kind: "decision", width: 196,
      value: (t) => t.crm === "unknown" ? { state: "unavailable", label: "Unavailable · no decision" } : t.crm === "vip" ? { state: "needs-review", label: "Needs review · VIP" } : "Not VIP",
    },
    { key: "at", header: "CRM lookup", kind: "mono", width: 164, value: (t) => t.crm === "unknown" ? "No result · timed out 5 s" : `${crm[t.id]?.at ?? "10:18"}` },
    { key: "after", header: "After this action", width: 136, value: after },
  ];
  const tabRows: Record<string, Ticket[]> = {
    all: tickets,
    unchecked: tickets.filter((t) => t.crm === "unknown"),
    passed: tickets.filter((t) => t.crm === "not-vip"),
    vip: tickets.filter((t) => t.crm === "vip"),
  };
  const tabName: Record<string, string> = { all: "all", unchecked: "not checked", passed: "not VIP", vip: "VIP" };

  /* ---- banner ---- */
  const banner =
    phase === "review" ? (
      <RunStatusBanner
        state="waiting"
        summary={`1 bulk action needs your decision: ${n} tickets get one canned reply and are marked solved. ${blockers.length ? `${blockers.length} of them can't be sent safely yet.` : "All of them passed the VIP check."} Nothing has been sent.`}
        action={{ label: "Review now", variant: "secondary", onClick: () => document.getElementById("review-panel")?.focus() }}
      />
    ) : phase === "approved" ? (
      <RunStatusBanner state="running" summary={`Approved by ${LEAD.name}. Sending ${n} replies in a few seconds; you can cancel until it runs.`} />
    ) : phase === "executed" ? (
      allUnknown.length ? (
        <RunStatusBanner state="completed-errors" summary={`${n} replies sent and ${n} tickets solved. ${allUnknown.length} tickets had no VIP check because CRM was unavailable; they were not sent a reply. 0 rejected.`} />
      ) : (
        <RunStatusBanner state="completed" summary={`${n} replies sent and ${n} tickets solved. ${TOTAL - n} tickets were left open for a person. 0 rejected, 0 faults.`} />
      )
    ) : (
      <RunStatusBanner state="cancelled" summary={`Rejected by ${LEAD.name}. Nothing was sent and all ${TOTAL} tickets are still open, including ${allUnknown.length} with no VIP check.`} />
    );

  /* ---- what happens under each choice ---- */
  const names = blockerIds.length ? list(blockerIds) : list(allUnknown.map((t) => t.id));
  const taken = phase === "review" ? null : phase === "rejected" ? "reject" : edited ? "edit" : "approve";
  const options: { key: string; verb: string; body: React.ReactNode }[] = [
    {
      key: "approve",
      verb: "Approve",
      body: blockers.length ? (
        <>Unavailable while {names} {blockers.length === 1 ? "is" : "are"} in the action. They would get the canned reply with no VIP check and be marked solved. If either is a VIP account, that reply can&apos;t be recalled.</>
      ) : (
        <>Sends the canned reply to all <span className="font-mono">{n}</span> tickets and marks them solved. {excluded.length ? `${list(excluded)} stay open.` : ""}</>
      ),
    },
    {
      key: "edit",
      verb: "Edit before running",
      body: (
        <>Removes {names} from this action. They get no reply and stay open for a person to check or write. The other <span className="font-mono">{TOTAL - Math.max(blockers.length, excluded.length)}</span> tickets still get the canned reply and are marked solved.</>
      ),
    },
    {
      key: "reject",
      verb: "Reject",
      body: <>Nothing is sent. All <span className="font-mono">{TOTAL}</span> tickets stay open, including {names}. The copilot is told why.</>,
    },
  ];

  const toolInput = formatIds(inScope.map((t) => t.id));
  const panelState = phase === "review" ? "needs-review" : phase === "approved" ? "approved" : phase === "executed" ? "executed" : "rejected";

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 px-cs-8 py-cs-8">
      <header className="flex flex-col gap-cs-2">
        <p className="text-overline uppercase text-text-tertiary">Support copilot · bulk action review</p>
        <h1 className="text-heading-1 text-text-primary">Close {TOTAL} tickets in “{QUEUE}”?</h1>
        <p className="max-w-content-prose text-body-m text-text-secondary">
          A carrier delay this morning. The copilot proposes one canned reply to every open ticket in the queue, then marks each solved. It&apos;s <span className="font-mono">10:20</span>; the VIP checks ran at <span className="font-mono">10:18</span>.
        </p>
      </header>

      {banner}

      <div className="flex flex-col gap-cs-6 lg:flex-row lg:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-6">
          <Card title="What will happen" titleAs="h2" region className="flex flex-col gap-cs-3">
            <div className="grid grid-cols-2 gap-cs-3 xl:grid-cols-4">
              <MetricTile label="Tickets in this action" value={String(n)} delta={n === TOTAL ? `all open in “${QUEUE}”` : `${TOTAL - n} removed by edit`} />
              <MetricTile label="Checked · not VIP" value={String(checkedOk)} delta="CRM lookup at 10:18" />
              <MetricTile label="Not checked" value={String(unknown.length)} delta={unknown.length ? "CRM timed out after 5 s" : retried ? "retry returned a result" : "none in this action"} />
              <MetricTile label="Replies sent so far" value={String(sentCount ?? 0)} delta={sentCount === null ? "nothing sent yet" : "can't be recalled"} />
            </div>
            <div className="grid gap-cs-3 xl:grid-cols-2">
              <div className="flex flex-col gap-cs-1-5">
                <span className="text-label-s text-text-secondary">Reply sent to each customer · macro “{MACRO_NAME}”</span>
                <pre className="whitespace-pre-wrap rounded-sm bg-surface-inset p-cs-3 font-mono text-code-m text-text-primary inset-ring inset-ring-border-subtle">{MACRO_BODY}</pre>
                <span className="text-caption text-text-tertiary">Fields in braces are filled per ticket when the reply is sent. The same text goes to every ticket.</span>
              </div>
              <div className="flex flex-col gap-cs-1-5">
                <span className="text-label-s text-text-secondary">Then, on each ticket</span>
                <ul className="flex flex-col gap-cs-2 rounded-sm bg-surface-inset p-cs-3 text-body-s text-text-primary inset-ring inset-ring-border-subtle">
                  <li>Status set to <Badge size="sm" label="Solved" /></li>
                  <li>A sent reply can&apos;t be recalled.</li>
                  <li>A solved ticket can be reopened, but the customer has already received the reply.</li>
                </ul>
              </div>
            </div>
          </Card>

          <Card title="Policy and how each ticket was checked" titleAs="h2" region className="flex flex-col gap-cs-3">
            <div className="rounded-sm bg-surface-inset p-cs-3 inset-ring inset-ring-border-subtle">
              <p className="text-label-m text-text-primary">Support policy · VIP accounts</p>
              <p className="mt-cs-1 max-w-content-prose text-body-s text-text-secondary">
                Tickets from VIP accounts need a reply written by a person. They can&apos;t get a canned reply and can&apos;t be closed in bulk.
              </p>
            </div>
            <ul className="flex flex-col gap-cs-1 text-body-s text-text-secondary">
              <li><span className="font-mono text-text-primary">{TICKETS.length - 2}</span> tickets: crm.get_account at <span className="font-mono text-text-primary">10:18</span> returned VIP = No. The policy doesn&apos;t apply, so the canned reply is allowed.</li>
              <li><span className="font-mono text-text-primary">2</span> tickets: crm.get_account timed out after <span className="font-mono text-text-primary">5 s</span>. VIP status is unknown, so the policy was <strong className="font-medium text-text-primary">Not checked</strong>. The copilot still included both in the proposal.</li>
              <li><span className="font-mono text-text-primary">0</span> tickets were found to be VIP{retried ? " in the first pass" : ""}. <span className="font-mono text-text-primary">0</span> were rejected; the 2 unchecked are faults, counted apart.</li>
            </ul>
            <div className="grid gap-cs-3 xl:grid-cols-2">
              {TICKETS.filter((t) => t.crm === "unknown").map((t) => {
                const now = crm[t.id];
                return (
                  <ExplanationCard
                    key={t.id}
                    titleAs="h3"
                    outcome="unavailable"
                    subject={`${t.id} · ${t.account} · ${t.customer}`}
                    time="10:18"
                    explanation={`No decision. CRM didn't respond within 5 s, so ${t.id} wasn't checked against the VIP policy. This isn't a rejection, and it doesn't mean the account is or isn't VIP.`}
                    note={now ? <span className="text-body-s text-text-secondary">Retried at <span className="font-mono">{now.at}</span>: {now.crm === "vip" ? "VIP = Yes. Needs a reply written by a person." : "VIP = No."}</span> : undefined}
                  />
                );
              })}
            </div>
            {phase === "review" && !edited && !retried ? (
              <div className="flex flex-wrap items-center gap-cs-3">
                <Button variant="secondary" size="sm" label="Retry CRM lookup for 2 tickets" onClick={retry} />
                <span className="text-caption text-text-tertiary">Runs crm.get_account again for {list(["T-5512", "T-5530"])}. Read-only; nothing is sent.</span>
              </div>
            ) : null}
          </Card>

          <section aria-labelledby="tickets-h" className="flex flex-col gap-cs-3">
            <h2 id="tickets-h" className="text-heading-3 text-text-primary">Tickets in this action</h2>
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList aria-label="Filter tickets by VIP check">
                <Tab value="all" label="All" count={tabRows.all.length} />
                <Tab value="unchecked" label="Not checked" count={tabRows.unchecked.length} disabled={tabRows.unchecked.length === 0} />
                <Tab value="passed" label="Not VIP" count={tabRows.passed.length} />
                <Tab value="vip" label="VIP" count={tabRows.vip.length} disabled={tabRows.vip.length === 0} />
              </TabsList>
              {Object.keys(tabRows).map((k) => (
                <TabsPanel key={k} value={k} className="pt-cs-3">
                  <DataTable
                    label={`Tickets, ${tabName[k]}`}
                    width="fill"
                    columns={columns}
                    rows={tabRows[k]}
                    rowKey={(t) => t.id}
                    footer={`${tabRows[k].length} of ${TOTAL} tickets`}
                    emptyMessage="No tickets in this view."
                  />
                </TabsPanel>
              ))}
            </Tabs>
          </section>
        </div>

        <div className="flex w-full flex-col gap-cs-6 lg:w-panel-review lg:shrink-0">
          <ReviewPanel
            id="review-panel"
            tabIndex={-1}
            titleAs="h2"
            state={panelState}
            actor="Support copilot"
            time="10:19:41"
            title={`Send the canned reply to ${n} tickets and mark them solved`}
            explanation={
              blockers.length
                ? `Needs review · Support policy. ${checkedOk} of ${n} tickets passed the VIP check; ${blockers.length} ${blockers.length === 1 ? "has" : "have"} not (${list(blockerIds)}).`
                : `Needs review · Support policy. All ${n} tickets in this action passed the VIP check (VIP = No).`
            }
            details={[
              { key: "Queue", value: QUEUE },
              { key: "Reply", value: MACRO_NAME },
              { key: "Then", value: "Status → solved, on each ticket" },
              { key: "Checked", value: `${checkedOk} of ${n} · not VIP` },
              ...(blockers.length ? [{ key: "Not checked", value: `${blockerIds.join(", ")}` }] : []),
            ]}
            toolCall={{ name: "tickets.bulk_reply_and_solve", input: toolInput }}
            consequence={`Approve sends the reply once to each of ${n} tickets and marks each solved. A sent reply can't be recalled. A solved ticket can be reopened, but the customer will already have the reply.`}
            approveUnavailable={phase === "review" ? approveUnavailable : undefined}
            signedBy={LEAD}
            signedAt={signedAt}
            countdown={5}
            edited={edited}
            diff={
              <DiffView
                surface="flat"
                editedBy={LEAD.name}
                editedAt={signedAt}
                showBadge={false}
                fields={[
                  { field: "Tickets", before: `${TOTAL}`, after: `${n}` },
                  { field: "Removed", before: "none", after: excluded.join(", ") || "none" },
                  { field: "Reply", before: MACRO_NAME, after: MACRO_NAME },
                  { field: "Then", before: "solved", after: "solved" },
                ]}
              />
            }
            result={`Ran at ${log[log.length - 1]?.time ?? ""}. tickets.bulk_reply_and_solve sent ${sentCount ?? n} replies and solved ${sentCount ?? n} tickets in 2.1 s. ${excluded.length ? `${list(excluded)} were left open.` : ""} Recorded in the audit log.`}
            rejectedBy={LEAD.name}
            rejectedAt={log[log.length - 1]?.time ?? ""}
            rejectReason={rejectReason}
            onApprove={approve}
            onEdit={edit}
            onReject={reject}
            onCancel={cancel}
            onRun={run}
          />

          {edited && phase === "review" ? (
            <Card title="Your edit" titleAs="h2" className="flex flex-col gap-cs-2">
              <DiffView
                surface="flat"
                editedBy={LEAD.name}
                editedAt={log.find((e) => e.id.startsWith("e-"))?.time ?? ""}
                fields={[
                  { field: "Tickets", before: `${TOTAL}`, after: `${n}` },
                  { field: "Removed", before: "none", after: excluded.join(", ") },
                  { field: "Reply", before: MACRO_NAME, after: MACRO_NAME },
                  { field: "Then", before: "solved", after: "solved" },
                ]}
              />
              <p className="text-body-s text-text-secondary">{list(excluded)} stay open, with no reply. Approve now runs the edited version.</p>
              <div><Button variant="ghost" size="sm" label="Undo edit" onClick={undoEdit} /></div>
            </Card>
          ) : null}

          <Card title={`What happens to ${list(allUnknown.map((t) => t.id))}`} titleAs="h2" region className="flex flex-col gap-cs-3">
            <p className="text-body-s text-text-secondary">Their VIP status is {retried ? "now known for one and still being handled by your choice" : "unknown"}. This is what each choice does to them and to the rest.</p>
            <ul className="flex flex-col">
              {options.map((o) => (
                <li key={o.key} className="flex flex-col gap-cs-1 border-b border-border-subtle py-cs-2 last:border-b-0">
                  <span className="flex items-center gap-cs-2 text-label-m text-text-primary">
                    {o.verb}
                    {taken === o.key ? <Badge size="sm" label="Chosen" /> : null}
                    {o.key === "approve" && blockers.length && phase === "review" ? <Badge size="sm" label="Unavailable now" /> : null}
                  </span>
                  <span className="text-body-s text-text-secondary">{o.body}</span>
                </li>
              ))}
            </ul>
          </Card>

          <DecisionTimeline
            titleAs="h2"
            title="What the copilot has done"
            entries={log}
            count={`${log.length} entries`}
            selectedId={lastId}
            drawSignatureFor={lastId}
          />
        </div>
      </div>
    </main>
  );
}
