"use client";

import * as React from "react";
import { person } from "@/lib/decision";
import { CANNED_REPLY, QUEUE, TICKETS, UNCHECKED_IDS, type CheckResult, type Ticket } from "@/lib/tickets";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataFreshness } from "@/components/ui/data-freshness";
import { DataTable, type Column } from "@/components/ui/data-table";
import { DecisionBadge } from "@/components/ui/decision-badge";
import { DecisionTimeline, type TimelineEntry } from "@/components/ui/decision-timeline";
import { DiffView } from "@/components/ui/diff-view";
import { ExplanationCard } from "@/components/ui/explanation-card";
import { MetricTile } from "@/components/ui/metric-tile";
import { ReviewPanel, type ReviewState } from "@/components/ui/review-panel";
import { RunStatusBanner } from "@/components/ui/run-status-banner";
import { Tab, Tabs, TabsList, TabsPanel } from "@/components/ui/tabs";

const LEAD = person("Support lead");
const START_SECONDS = 10 * 3600 + 20 * 60;

type Phase = "review" | "approved" | "sent" | "rejected";
type Mode = "proposed" | "edited";

const fmt = (s: number) => {
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  return [h, m, sec].map((v) => String(v).padStart(2, "0")).join(":");
};
const Mono = ({ children }: { children: React.ReactNode }) => <span className="font-mono">{children}</span>;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

const INITIAL_LOG: TimelineEntry[] = [
  { id: "l1", state: "executed", summary: `tickets.list · read queue “${QUEUE}”, 40 open tickets`, actor: "Support copilot", time: "10:14:06" },
  { id: "l2", state: "executed", summary: "carrier.notice · carrier delay this morning matches all 40 tickets", actor: "Support copilot", time: "10:14:09" },
  { id: "l3", state: "executed", summary: "crm.account_lookup · 38 of 40 accounts answered: 38 not VIP, 0 VIP", actor: "Support copilot", time: "10:18:41" },
  { id: "l4", state: "unavailable", summary: "crm.account_lookup ACC-20417 (T-5512) · no response within 5 s. This isn't a rejection.", actor: "CRM lookup", time: "10:18:14" },
  { id: "l5", state: "unavailable", summary: "crm.account_lookup ACC-20982 (T-5530) · no response within 5 s. This isn't a rejection.", actor: "CRM lookup", time: "10:18:32" },
  { id: "l6", state: "proposed", summary: "tickets.bulk_reply_and_solve · canned reply + solved, 40 tickets, including the 2 with no VIP check", actor: "Support copilot", time: "10:19:50" },
  { id: "l7", state: "needs-review", summary: "VIP policy · VIP tickets need a person-written reply. 38 checked not VIP, 2 not checked.", actor: "Support policy", time: "10:19:50" },
];

export function BulkReview() {
  const [phase, setPhase] = React.useState<Phase>("review");
  const [mode, setMode] = React.useState<Mode>("proposed");
  const [retried, setRetried] = React.useState<Record<string, CheckResult>>({});
  const [log, setLog] = React.useState<TimelineEntry[]>(INITIAL_LOG);
  const [tab, setTab] = React.useState("tickets");
  const [rejectInfo, setRejectInfo] = React.useState<{ at: string; reason: string }>({ at: "", reason: "" });
  const [times, setTimes] = React.useState<{ edited?: string; approved?: string; ran?: string }>({});
  const [lastSigned, setLastSigned] = React.useState<string | undefined>();
  const clock = React.useRef(START_SECONDS);

  const stamp = () => { clock.current += 9; return fmt(clock.current); };
  const addLog = (e: TimelineEntry) => setLog((l) => [...l, e]);

  // ---- derived plan ----
  const tickets: Ticket[] = React.useMemo(
    () => TICKETS.map((t) => ({ ...t, check: retried[t.id] ?? t.check })),
    [retried],
  );
  const notVip = tickets.filter((t) => t.check === "not-vip");
  const unchecked = tickets.filter((t) => t.check === "unchecked");
  const vip = tickets.filter((t) => t.check === "vip");
  const blockers = tickets.filter((t) => t.check !== "not-vip");
  const sendIds = new Set((mode === "proposed" ? tickets : notVip).map((t) => t.id));
  const sendCount = sendIds.size;
  const leftOpen = tickets.filter((t) => !sendIds.has(t.id));
  const leftOpenIds = leftOpen.map((t) => t.id);

  const blockedReason =
    mode === "proposed" && blockers.length > 0
      ? `approving would send all 40 as proposed, including ${[
          unchecked.length ? `${plural(unchecked.length, "ticket", "tickets")} with no VIP check` : "",
          vip.length ? `${plural(vip.length, "VIP ticket", "VIP tickets")}` : "",
        ].filter(Boolean).join(" and ")} (${blockers.map((t) => t.id).join(", ")}). Policy says VIP tickets can't get a canned reply, and a sent reply can't be recalled. Use Edit before running to send only the ${notVip.length} tickets checked as not VIP.`
      : undefined;

  const reviewState: ReviewState = phase === "review" ? "needs-review" : phase === "approved" ? "approved" : phase === "sent" ? "executed" : "rejected";

  // ---- actions ----
  const retry = (id: string) => {
    const t = TICKETS.find((x) => x.id === id)!;
    const result: CheckResult = id === "T-5512" ? "not-vip" : "vip";
    setRetried((r) => ({ ...r, [id]: result }));
    const time = stamp();
    addLog(
      result === "vip"
        ? { id: `retry-${id}`, state: "needs-review", summary: `crm.account_lookup ${t.account} (${id}) retried by Support lead · VIP. Policy needs a person-written reply; it can't be in the bulk action.`, actor: "CRM lookup", time }
        : { id: `retry-${id}`, state: "executed", summary: `crm.account_lookup ${t.account} (${id}) retried by Support lead · not VIP, 1.2 s`, actor: "CRM lookup", time },
    );
  };

  const edit = () => {
    const time = stamp();
    setMode("edited");
    setTimes((x) => ({ ...x, edited: time }));
    setLastSigned(`edit-${time}`);
    addLog({ id: `edit-${time}`, kind: "countersigned", state: "edited", signedBy: LEAD, time, summary: `Narrowed to the ${notVip.length} tickets checked as not VIP. ${blockers.map((t) => t.id).join(", ")} stay open with no reply.` });
  };
  const undoEdit = () => {
    const time = stamp();
    setMode("proposed");
    addLog({ id: `undo-${time}`, state: "needs-review", summary: "Edit undone · back to the original proposal of 40 tickets, awaiting review", actor: "Support lead", time });
  };
  const approve = () => {
    const time = stamp();
    setPhase("approved");
    setTimes((x) => ({ ...x, approved: time }));
    setLastSigned(`approve-${time}`);
    addLog({ id: `approve-${time}`, kind: "countersigned", state: mode === "edited" ? "edited" : "approved", signedBy: LEAD, time, summary: `Approved: canned reply + solved for ${sendCount} tickets. Runs in 3 s unless cancelled.` });
  };
  const cancel = () => {
    const time = stamp();
    setPhase("review");
    addLog({ id: `cancel-${time}`, state: "needs-review", summary: "Cancelled before it ran · nothing was sent, back to review", actor: "Support lead", time });
  };
  const run = () => {
    const time = stamp();
    setPhase("sent");
    setTimes((x) => ({ ...x, ran: time }));
    addLog({ id: `run-${time}`, state: "executed", summary: `tickets.bulk_reply_and_solve · canned reply sent and ${sendCount} tickets solved. ${leftOpen.length ? `${leftOpenIds.join(", ")} left open.` : ""}`, actor: "Support copilot", time });
  };
  const reject = (reason: string) => {
    const time = stamp();
    setPhase("rejected");
    setRejectInfo({ at: time, reason });
    addLog({ id: `reject-${time}`, state: "rejected", summary: `Bulk action rejected by Support lead · nothing sent, all 40 tickets stay open${reason ? ` · “${reason}”` : ""}`, actor: "Support lead", time });
  };

  // ---- run banner ----
  const banner =
    phase === "sent"
      ? leftOpen.length > 0 && unchecked.length > 0
        ? { state: "completed-errors" as const, summary: <>Completed with errors · <Mono>{sendCount}</Mono> replies sent and tickets solved. <Mono>{unchecked.length}</Mono> had no VIP check because the CRM didn&apos;t respond; they were not sent.</> }
        : { state: "completed" as const, summary: <>Completed · <Mono>{sendCount}</Mono> replies sent and tickets solved.{leftOpen.length ? <> <Mono>{leftOpen.length}</Mono> left open for a person-written reply.</> : null}</> }
      : phase === "rejected"
        ? { state: "cancelled" as const, summary: <>Cancelled · you rejected the bulk action. Nothing was sent; all <Mono>40</Mono> tickets are still open.</> }
        : phase === "approved"
          ? { state: "running" as const, summary: <>Approved by you · sending to <Mono>{sendCount}</Mono> tickets in 3 s. You can still cancel.</> }
          : { state: "waiting" as const, summary: <>Waiting for review · nothing has been sent. <Mono>{unchecked.length}</Mono> of <Mono>40</Mono> tickets have no VIP check.</> };

  // ---- ticket table ----
  const effect = (t: Ticket) => {
    const included = sendIds.has(t.id);
    if (phase === "rejected") return "Open · nothing sent";
    if (phase === "sent") return included ? "Reply sent · Solved" : "Open · no reply sent";
    return included ? "Canned reply + Solved" : "Stays open · no reply";
  };
  const columns: Column<Ticket>[] = [
    { key: "id", header: "Ticket", kind: "mono", width: 90, value: (t) => t.id },
    { key: "customer", header: "Customer", value: (t) => t.customer },
    { key: "account", header: "Account", kind: "mono", width: 120, value: (t) => t.account },
    { key: "order", header: "Order", kind: "mono", width: 110, value: (t) => t.order },
    {
      key: "check", header: "VIP check", kind: "decision", width: 230,
      value: (t) =>
        t.check === "not-vip" ? { state: "approved", label: "Not VIP" }
          : t.check === "vip" ? { state: "needs-review", label: "VIP · needs a person" }
            : { state: "unavailable", label: "Unavailable · no decision" },
      sortValue: (t) => t.check === "unchecked" ? 0 : t.check === "vip" ? 1 : 2,
    },
    { key: "checkedAt", header: "Checked", kind: "mono", width: 90, value: (t) => (t.check === "unchecked" ? null : t.checkedAt) },
    { key: "effect", header: sendLabel(phase), width: 190, value: effect, sortValue: (t) => (sendIds.has(t.id) ? 1 : 0) },
  ];

  const diffFields = [
    { field: "Tickets that get the reply", before: "40 tickets", after: `${sendCount} tickets` },
    { field: "Canned reply", before: CANNED_REPLY, after: CANNED_REPLY },
    { field: "Ticket status after", before: "Solved", after: "Solved" },
    ...leftOpen.map((t) => ({ field: t.id, before: "Reply + Solved", after: "Left open, no reply" })),
  ];

  const locked = phase !== "review";

  return (
    <main className="mx-auto flex max-w-content-max flex-col gap-cs-6 p-cs-8">
      <header className="flex flex-wrap items-end justify-between gap-cs-4">
        <div className="flex min-w-0 flex-col gap-cs-1">
          <p className="text-overline text-text-tertiary">Support copilot · bulk action · <Mono>10:20</Mono></p>
          <h1 className="text-heading-1">Close 40 “{QUEUE}” tickets with a canned reply?</h1>
          <p className="max-w-content-prose text-body-m text-text-secondary">
            Carrier delay this morning. The copilot proposes the same reply to every ticket and marking each one solved. Nothing has been sent.
          </p>
        </div>
        <DataFreshness status="updated" label="VIP status checked" time="10:18" age="2 min ago" />
      </header>

      <RunStatusBanner state={banner.state} summary={banner.summary} />

      <div className="flex flex-col gap-cs-6 xl:flex-row xl:items-start">
        <div className="flex min-w-0 flex-1 flex-col gap-cs-6">
          {/* What will happen */}
          <Card title="What will happen" titleAs="h2" className="flex flex-col gap-cs-4">
            <div className="grid gap-cs-3 md:grid-cols-3">
              <MetricTile label="Tickets in the proposal" value="40" />
              <MetricTile label="Will get the reply and be solved" value={String(sendCount)} />
              <MetricTile label="Stay open, no reply" value={String(leftOpen.length)} />
            </div>
            <div className="flex flex-col gap-cs-2">
              <h3 className="text-label-m text-text-secondary">Reply sent to each customer, identical for all</h3>
              <blockquote className="rounded-sm bg-surface-inset px-cs-4 py-cs-3 text-body-m inset-ring inset-ring-border-subtle">{CANNED_REPLY}</blockquote>
              <p className="text-body-s text-text-secondary">
                Then each ticket is marked <strong className="font-medium text-text-primary">Solved</strong>. A sent reply can&apos;t be recalled. A solved ticket can be reopened, but the customer has already received the reply.
              </p>
            </div>
          </Card>

          {/* Policy and checks */}
          <Card title="Policy and how each ticket was checked" titleAs="h2" className="flex flex-col gap-cs-4">
            <p className="text-body-m">
              <strong className="font-medium">VIP policy.</strong>{" "}
              <span className="text-text-secondary">Tickets from VIP accounts need a reply written by a person. They can&apos;t get a canned reply or be closed in bulk.</span>
            </p>
            <p className="text-body-s text-text-secondary">
              The copilot looked up each ticket&apos;s account in the CRM at <Mono>10:18</Mono>. A ticket can only go in the bulk action if its account is known not to be VIP.
            </p>
            <div className="grid gap-cs-3 md:grid-cols-3">
              <MetricTile label="Checked · not VIP" value={String(notVip.length)} />
              <MetricTile label="Checked · VIP" value={String(vip.length)} />
              <MetricTile label="Not checked · CRM timed out" value={String(unchecked.length)} />
            </div>
            <div className="grid gap-cs-4 lg:grid-cols-2">
              {UNCHECKED_IDS.map((id) => {
                const t = tickets.find((x) => x.id === id)!;
                const orig = TICKETS.find((x) => x.id === id)!;
                return t.check === "unchecked" ? (
                  <ExplanationCard
                    key={id}
                    outcome="unavailable"
                    titleAs="h3"
                    subject={`${t.id} · ${t.account}`}
                    time="10:18"
                    explanation={`No decision. The CRM didn't respond within 5 s, so VIP status for ${t.account} is unknown and the policy couldn't be applied. This isn't a rejection, and it isn't a pass.`}
                    actions={<Button variant="secondary" size="sm" label={`Retry CRM check for ${t.id}`} disabled={locked} onClick={() => retry(id)} />}
                  />
                ) : (
                  <Card key={id} titleAs="h3" title={<span className="font-mono">{t.id} · {t.account}</span>} className="flex flex-col gap-cs-2">
                    <DecisionBadge state={t.check === "vip" ? "needs-review" : "approved"} />
                    <p className="text-body-s text-text-secondary">
                      {t.check === "vip"
                        ? `Retried by Support lead: ${t.account} is VIP. Policy needs a person-written reply, so this ticket can't be in the bulk action and stays open.`
                        : `Retried by Support lead: ${t.account} is not VIP, so this ticket can be included.`}{" "}
                      The original check ({orig.id}) was unavailable at <Mono>10:18</Mono>.
                    </p>
                  </Card>
                );
              })}
            </div>
          </Card>

          {/* Per-choice outcome for the unchecked tickets */}
          <section aria-labelledby="choices-h" className="flex flex-col gap-cs-3">
            <h2 id="choices-h" className="text-heading-3">What happens to the unchecked tickets under each choice</h2>
            <div className="grid gap-cs-4 lg:grid-cols-3">
              {choiceCards(tickets.filter((t) => (UNCHECKED_IDS as readonly string[]).includes(t.id)), blockers.length > 0).map((c) => (
                <Card key={c.title} titleAs="h3" title={c.title} className="flex flex-col gap-cs-3">
                  <div>{c.badge}</div>
                  <ul className="flex flex-col gap-cs-2 text-body-s text-text-secondary">
                    {c.lines.map((l) => <li key={l}>{l}</li>)}
                  </ul>
                </Card>
              ))}
            </div>
          </section>

          {mode === "edited" ? (
            <section aria-labelledby="edit-h" className="flex flex-col gap-cs-3">
              <h2 id="edit-h" className="sr-only">Your edit</h2>
              <DiffView fields={diffFields} editedBy="Support lead" editedAt={times.edited ?? "10:20"} />
              {phase === "review" ? (
                <div><Button variant="ghost" size="sm" label="Undo edit, restore the original 40" onClick={undoEdit} /></div>
              ) : null}
            </section>
          ) : null}

          {/* Tickets and log */}
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList aria-label="Tickets and copilot log">
              <Tab value="tickets" label="Tickets" count={40} />
              <Tab value="log" label="Copilot log" count={log.length} />
            </TabsList>
            <TabsPanel value="tickets" className="pt-cs-4">
              <DataTable
                label="The 40 tickets in the proposal"
                width="fill"
                columns={columns}
                rows={tickets}
                rowKey={(t) => t.id}
                defaultSort={{ key: "check", direction: "ascending" }}
                footer={`${tickets.length} of 40 tickets · ${sendCount} get the reply · ${leftOpen.length} stay open`}
              />
            </TabsPanel>
            <TabsPanel value="log" className="pt-cs-4">
              <DecisionTimeline
                titleAs="h2"
                title="What the copilot has done"
                entries={log}
                count={`${log.length} of ${log.length} entries`}
                drawSignatureFor={lastSigned}
              />
            </TabsPanel>
          </Tabs>
        </div>

        <div className="xl:w-panel-review xl:shrink-0">
          <ReviewPanel
            titleAs="h2"
            state={reviewState}
            edited={mode === "edited"}
            actor="Support copilot"
            time="10:19:50"
            title={`Send the canned reply to ${sendCount} tickets and mark them solved`}
            explanation={
              mode === "edited"
                ? `Edited by you at ${times.edited}. Only tickets checked as not VIP are included. ${leftOpen.length ? `${leftOpenIds.join(" and ")} stay open with no reply.` : ""}`
                : `Needs review · VIP policy. ${plural(unchecked.length, "ticket has", "tickets have")} no VIP check${vip.length ? ` and ${plural(vip.length, "is VIP", "are VIP")}` : ""}; VIP tickets need a person-written reply.`
            }
            details={[
              { key: "Queue", value: QUEUE },
              { key: "Reply", value: CANNED_REPLY },
              { key: "Then", value: "Each ticket marked Solved" },
              { key: "Tickets", value: <Mono>{sendCount} of 40{leftOpen.length ? ` · ${leftOpenIds.join(", ")} left open` : ""}</Mono> },
            ]}
            toolCall={{
              name: "tickets.bulk_reply_and_solve",
              input: {
                queue: QUEUE,
                reply: CANNED_REPLY,
                set_status: "solved",
                ticket_range: "T-5501 … T-5540",
                except: leftOpenIds,
                ticket_count: sendCount,
              },
            }}
            consequence={`Approve sends the same canned reply to ${sendCount} customers and marks ${sendCount} tickets solved. A sent reply can't be recalled. A solved ticket can be reopened, but the customer will already have the reply.`}
            approveUnavailable={blockedReason}
            signedBy={LEAD}
            signedAt={times.approved}
            countdown={3}
            diff={mode === "edited" ? <DiffView surface="flat" fields={diffFields} editedBy="Support lead" editedAt={times.edited ?? ""} /> : undefined}
            result={`Ran at ${times.ran}. Canned reply sent and ${sendCount} tickets marked solved. ${leftOpen.length ? `${leftOpenIds.join(", ")} stay open with no reply. ` : ""}Replies can't be recalled; solved tickets can be reopened. Recorded in the copilot log.`}
            rejectedBy="Support lead"
            rejectedAt={rejectInfo.at}
            rejectReason={rejectInfo.reason}
            onApprove={approve}
            onEdit={edit}
            onReject={reject}
            onCancel={cancel}
            onRun={run}
            onViewTimeline={() => setTab("log")}
          />
        </div>
      </div>
    </main>
  );
}

function sendLabel(phase: Phase) {
  return phase === "sent" ? "Result" : phase === "rejected" ? "Result" : "If approved";
}

function choiceCards(two: Ticket[], blocked: boolean) {
  const list = (f: (t: Ticket) => string) => two.map(f);
  const status = (t: Ticket) => (t.check === "vip" ? `${t.id}: VIP` : t.check === "not-vip" ? `${t.id}: not VIP` : `${t.id}: VIP status unknown`);
  return [
    {
      title: "Approve as proposed",
      badge: <DecisionBadge state={blocked ? "unavailable" : "approved"} />,
      lines: [
        blocked ? "Not available while any ticket is unchecked or VIP: it would run exactly what's listed, all 40." : "Available: every ticket is checked as not VIP.",
        ...list((t) =>
          t.check === "not-vip"
            ? `${t.id}: checked, not VIP. Would get the reply and be solved.`
            : `${t.id} (${status(t).split(": ")[1]}): would get the canned reply and be solved. If VIP, that breaks policy and can't be recalled.`),
      ],
    },
    {
      title: "Edit before running",
      badge: <DecisionBadge state="edited" />,
      lines: [
        "Sends only to tickets checked as not VIP; the rest are removed from this action.",
        ...list((t) => `${t.id}: stays open, no reply, not solved. ${t.check === "vip" ? "Needs a person-written reply." : "Retry the CRM check or reply by hand."}`),
      ],
    },
    {
      title: "Reject",
      badge: <DecisionBadge state="rejected" />,
      lines: [
        "Nothing is sent to any of the 40 tickets; all stay open.",
        ...list((t) => `${t.id}: stays open, no reply, not solved.`),
      ],
    },
  ];
}
