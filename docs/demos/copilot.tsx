"use client";

/*
 * Copilot demo: "Ops copilot review queue". Built only from registry components plus layout.
 * Everything is fictional and client-side: nothing is persisted, nothing is sent, and Reset returns to the start.
 */
import * as React from "react";
import { RotateCcw } from "lucide-react";
import { person, type DecisionState } from "@/registry/countersign/lib/decision";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { DataFreshness } from "@/registry/countersign/ui/data-freshness";
import { DataTable, type Column } from "@/registry/countersign/ui/data-table";
import { ReviewPanel, type ReviewState } from "@/registry/countersign/ui/review-panel";
import { ToolCallCard } from "@/registry/countersign/ui/tool-call-card";
import { DiffView, type DiffField } from "@/registry/countersign/ui/diff-view";
import { DecisionTimeline, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { ConfidenceIndicator } from "@/registry/countersign/ui/confidence-indicator";
import { SideDrawer } from "@/registry/countersign/ui/side-drawer";
import { Input } from "@/registry/countersign/ui/input";
import { Button } from "@/registry/countersign/ui/button";
import { Toast, ToastProvider } from "@/registry/countersign/ui/toast";
import { json } from "@/docs/fixtures";

const SAM = person("Sam Reyes");

type Item = {
  id: string;
  time: string;
  state: DecisionState;
  tool: string;
  action: string;
  amount: string;
  panel: {
    title: string;
    explanation: string;
    details: { key: string; value: React.ReactNode }[];
    input: Record<string, unknown>;
    consequence: string;
    initial: ReviewState;
    actor: string;
    expiry?: string;
    expiredAt?: string;
    allowOverride?: boolean;
    rejectedBy?: string;
    editable?: { field: string; label: string; prefix?: string; value: string }[];
  };
};

const ITEMS: Item[] = [
  { id: "4821", time: "14:05:10", state: "needs-review", tool: "refunds.issue", action: "refunds.issue · order 4821", amount: "$240.00", panel: {
    title: "Send refund of $240 to order #4821", explanation: "Needs review · refund policy. $240.00 against a $100.00 auto-approve limit.",
    details: [{ key: "Order", value: "#4821 · 2 items · $312.40" }, { key: "Reason", value: "item_damaged · message 14:01" }, { key: "Confidence", value: <ConfidenceIndicator value={0.82} showLabel={false} /> }],
    input: { order_id: 4821, amount: 240.0, currency: "USD", notify_customer: true }, consequence: "Approve runs refunds.issue once. A sent refund can’t be recalled from here.",
    initial: "needs-review", actor: "Ops copilot", expiry: "expires in 28 min",
    editable: [{ field: "amount", label: "Refund amount", prefix: "$", value: "240.00" }, { field: "note", label: "Note to the customer", value: "" }],
  } },
  { id: "4815", time: "14:05:02", state: "edited", tool: "refunds.issue", action: "refunds.issue · order 4815 · ran 14:05:05", amount: "$180.00", panel: {
    title: "Send refund of $180 to order #4815", explanation: "Reviewed under the refund policy: $240.00 proposed against a $100.00 auto-approve limit; edited to $180.00.",
    details: [{ key: "Order", value: "#4815 · 3 items · $412.00" }, { key: "Reason", value: "item_damaged · photos 13:58" }],
    input: { order_id: 4815, amount: 180.0, currency: "USD", note: "Partial refund: one item kept" }, consequence: "", initial: "executed", actor: "Ops copilot",
  } },
  { id: "email", time: "14:04:58", state: "needs-review", tool: "email.send", action: "email.send · delay notice to 312 customers", amount: "312 emails", panel: {
    title: "Email a delay notice to 312 customers", explanation: "Needs review · bulk email policy. 312 recipients against a 50-recipient auto-send limit.",
    details: [{ key: "Template", value: "delay_notice_v3 · 2 paragraphs" }, { key: "Recipients", value: "312 · orders shipped 28–29 Nov" }, { key: "Confidence", value: <ConfidenceIndicator value={0.64} showLabel={false} /> }],
    input: { template: "delay_notice_v3", recipients: 312, send_at: "now" }, consequence: "Approve sends 312 emails once. Sent emails can’t be recalled.", initial: "needs-review", actor: "Ops copilot", expiry: "expires in 26 min",
  } },
  { id: "4830", time: "14:04:31", state: "needs-review", tool: "orders.cancel", action: "orders.cancel · order 4830", amount: "$1,180.00", panel: {
    title: "Cancel order #4830 ($1,180.00)", explanation: "Needs review · cancellation policy. $1,180.00 against a $500.00 auto-cancel limit.",
    details: [{ key: "Order", value: "#4830 · 1 item · $1,180.00" }, { key: "Reason", value: "customer request · chat 14:03" }, { key: "Confidence", value: <ConfidenceIndicator value={0.91} showLabel={false} /> }],
    input: { order_id: 4830, refund: "full", restock: true }, consequence: "Approve cancels the order and refunds $1,180.00 once.", initial: "needs-review", actor: "Ops copilot", expiry: "expires in 25 min",
  } },
  { id: "4790", time: "13:49:30", state: "rejected", tool: "refunds.issue", action: "refunds.issue · order 4790 · over $500", amount: "$620.00", panel: {
    title: "Send refund of $620 to order #4790", explanation: "Rejected by Refund policy · refund over $500. $620.00 against a $500.00 limit, over by $120.00.",
    details: [{ key: "Rule", value: "max_refund" }, { key: "Limit", value: "$500.00" }, { key: "Actual", value: "$620.00 · order total" }],
    input: { order_id: 4790, amount: 620.0, currency: "USD" }, consequence: "", initial: "rejected-check", actor: "Refund policy", allowOverride: true,
  } },
  { id: "4799", time: "13:32:11", state: "expired", tool: "refunds.issue", action: "refunds.issue · order 4799 · no review in 30 min", amount: "$95.00", panel: {
    title: "Send refund of $95 to order #4799", explanation: "Needed review under the refund policy: $95.00 for a repeat customer flagged for review.",
    details: [{ key: "Order", value: "#4799 · 1 item · $95.00" }], input: { order_id: 4799, amount: 95.0 }, consequence: "Expired after 30 min with no review. Nothing ran.", initial: "expired", actor: "Ops copilot", expiredAt: "expired 14:02:11",
  } },
];

const INITIAL_TIMELINE: TimelineEntry[] = [
  { id: "tl-4821", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", meta: "order 4821 · proposed 14:05:10 · expires in 28 min", amount: "$240.00" },
  { id: "tl-4815x", state: "executed", summary: "refunds.issue · order 4815 · succeeded in 840 ms", meta: "ran 14:05:05 → 14:05:06", amount: "$180.00" },
  { id: "tl-4815c", kind: "countersigned", state: "edited", signedBy: SAM, label: "Edited and approved by Sam Reyes", time: "14:05:02 · order 4815", amount: "$180.00" },
  { id: "tl-4790", state: "rejected", summary: "refund over $500 · $620.00 against $500.00", actor: "Refund policy", time: "13:49:30 · order 4790", amount: "$620.00" },
  { id: "tl-4822", state: "rejected", summary: "refund policy · duplicate of refund rf_2P1A", actor: "Refund policy", time: "13:49:02 · order 4822", amount: "$240.00" },
  { id: "tl-held", state: "held", summary: "nothing to refund for order 4822 (refunded 28 Nov)", actor: "Ops copilot", time: "13:40:10" },
  { id: "tl-unav", state: "unavailable", summary: "Payments API didn’t respond in 10 s", time: "13:38:40" },
];

const LABEL: Partial<Record<DecisionState, string>> = { "needs-review": "Needs review", edited: "Edited before running", rejected: "Rejected", expired: "Expired", executed: "Executed", approved: "Approved" };
const COLUMNS: Column<Item & { decision: DecisionState }>[] = [
  { key: "time", header: "Time", kind: "mono", width: 96, value: (r) => r.time, sortable: false },
  { key: "decision", header: "Decision", kind: "decision", width: 176, value: (r) => ({ state: r.decision, label: LABEL[r.decision] ?? r.decision }) },
  { key: "action", header: "Action", kind: "text", value: (r) => r.action },
  { key: "amount", header: "Amount", kind: "numeric", width: 120, align: "end", value: (r) => r.amount },
];

type PanelRuntime = { state: ReviewState; reason?: string; overrideReason?: string; edited?: DiffField[]; signedAt?: string; result?: string };
const clock = (base: string, plus: number) => { const [h, m, s] = base.split(":").map(Number); const t = h * 3600 + m * 60 + s + plus; return [Math.floor(t / 3600), Math.floor((t % 3600) / 60), t % 60].map((n) => String(n).padStart(2, "0")).join(":"); };

export function CopilotDemo() {
  const [run, setRun] = React.useState(0); // bump to reset everything
  return <CopilotDemoInner key={run} onReset={() => setRun((n) => n + 1)} />;
}

function CopilotDemoInner({ onReset }: { onReset: () => void }) {
  const [selected, setSelected] = React.useState("4821");
  const [decisions, setDecisions] = React.useState<Record<string, DecisionState>>(() => Object.fromEntries(ITEMS.map((i) => [i.id, i.state])));
  const [panels, setPanels] = React.useState<Record<string, PanelRuntime>>(() => Object.fromEntries(ITEMS.map((i) => [i.id, { state: i.panel.initial, signedAt: i.id === "4815" ? "14:05:02" : undefined, result: i.id === "4815" ? "Ran at 14:05:05. refunds.issue returned succeeded in 840 ms · refund rf_3M2X. Recorded in the timeline." : undefined, edited: i.id === "4815" ? EDIT_4815 : undefined }])));
  const [timeline, setTimeline] = React.useState(INITIAL_TIMELINE);
  const [drawFor, setDrawFor] = React.useState<string>();
  const [toasts, setToasts] = React.useState<{ id: string; title: string; body: string }[]>([]);
  const [editing, setEditing] = React.useState(false);
  const [editValues, setEditValues] = React.useState<Record<string, string>>({});
  const [now, setNow] = React.useState("14:05:12");
  const panelRef = React.useRef<HTMLDivElement>(null);
  // Enter on a queue row moves focus to the panel's first action, after the panel has rendered that item.
  const [focusPanel, setFocusPanel] = React.useState(0);
  React.useEffect(() => {
    if (focusPanel) panelRef.current?.querySelector<HTMLElement>("button:not([disabled])")?.focus();
  }, [focusPanel]);
  const timers = React.useRef<number[]>([]);
  React.useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const item = ITEMS.find((i) => i.id === selected)!;
  const rt = panels[selected];
  const setPanel = (id: string, patch: Partial<PanelRuntime>) => setPanels((p) => ({ ...p, [id]: { ...p[id], ...patch } }));
  const waiting = ITEMS.filter((i) => decisions[i.id] === "needs-review").length;
  const tick = () => { const t = clock(now, 2); setNow(t); return t; };

  const approve = (edited?: DiffField[]) => {
    const id = selected;
    setPanel(id, { state: "approving" });
    timers.current.push(window.setTimeout(() => {
      const at = tick();
      setPanel(id, { state: "approved", signedAt: at, edited });
      setDecisions((d) => ({ ...d, [id]: edited ? "edited" : "approved" }));
      const entryId = `tl-${id}-signed`;
      setDrawFor(entryId);
      setTimeline((tl) => [{ id: entryId, kind: "countersigned", state: edited ? "edited" : "approved", signedBy: SAM, label: edited ? `Edited and approved by ${SAM.name}` : undefined, time: `${at} · order ${id}`, amount: edited ? `$${edited.find((f) => f.field === "amount")?.after ?? ""}` : item.amount }, ...tl.filter((x) => x.id !== `tl-${id}`)]);
    }, 600));
  };

  const runNow = () => {
    const id = selected;
    const at = clock(now, 3);
    const amount = panels[id].edited ? `$${panels[id].edited!.find((f) => f.field === "amount")?.after ?? ""}` : item.amount;
    setPanel(id, { state: "executed", result: `Ran at ${at}. ${item.tool} returned succeeded in 790 ms. Recorded in the timeline.` });
    setDecisions((d) => ({ ...d, [id]: "executed" }));
    setTimeline((tl) => [{ id: `tl-${id}-ran`, state: "executed", summary: `${item.tool} · order ${id} · succeeded in 790 ms`, meta: `ran ${at}`, amount }, ...tl]);
    setToasts((t) => [...t, { id: `${id}-${at}`, title: `Executed · ${item.tool}`, body: `${item.action.split(" · ").slice(1).join(" · ")} · ${amount}. 790 ms.` }]);
  };

  const cancel = () => {
    const id = selected;
    setPanel(id, { state: "needs-review", edited: undefined });
    setDecisions((d) => ({ ...d, [id]: "needs-review" }));
    setTimeline((tl) => {
      const rest = tl.filter((x) => x.id !== `tl-${id}-signed`);
      if (rest.some((x) => x.id === `tl-${id}`)) return rest;
      const original: TimelineEntry = INITIAL_TIMELINE.find((x) => x.id === `tl-${id}`) ?? { id: `tl-${id}`, state: "needs-review", summary: item.panel.explanation, meta: `order ${id} · proposed ${item.time}` };
      return [original, ...rest];
    });
    setDrawFor(undefined);
  };

  const reject = (reason: string) => {
    const id = selected;
    const at = tick();
    setPanel(id, { state: "rejected", reason, signedAt: at });
    setDecisions((d) => ({ ...d, [id]: "rejected" }));
    setTimeline((tl) => [{ id: `tl-${id}-rej`, state: "rejected", summary: reason ? `reason: ${reason}` : "no reason given", actor: SAM.name, time: `${at} · order ${id}`, amount: item.amount }, ...tl.filter((x) => x.id !== `tl-${id}`)]);
  };

  const override = (reason: string) => {
    const id = selected;
    const at = tick();
    setPanel(id, { state: "overridden", overrideReason: reason, signedAt: at });
    setDecisions((d) => ({ ...d, [id]: "approved" }));
    const entryId = `tl-${id}-ovr`;
    setDrawFor(entryId);
    setTimeline((tl) => [{ id: entryId, kind: "override", signedBy: SAM, overriddenActor: "Refund policy", original: "Rejected by Refund policy · refund over $500 · $620.00 against $500.00", reason, time: `${at} · order ${id}`, amount: item.amount }, ...tl]);
  };

  const requestAgain = () => {
    setPanel(selected, { state: "needs-review" });
    setDecisions((d) => ({ ...d, [selected]: "needs-review" }));
  };

  const saveEdit = () => {
    const fields: DiffField[] = (item.panel.editable ?? []).map((f) => {
      const before = (item.panel.input as Record<string, unknown>)[f.field];
      const after = editValues[f.field] ?? f.value;
      const b = before === undefined ? undefined : typeof before === "number" ? before.toFixed(2) : String(before);
      return { field: f.field, before: b, after: after === "" ? undefined : f.field === "amount" ? Number(after).toFixed(2) : `"${after}"` };
    }).filter((f) => !(f.before === undefined && f.after === undefined));
    fields.push({ field: "currency", before: "\"USD\"", after: "\"USD\"" });
    setEditing(false);
    approve(fields);
  };

  const rows = ITEMS.map((i) => ({ ...i, decision: decisions[i.id] }));
  const selectedEntry = timeline.find((e) => e.id.startsWith(`tl-${selected}`))?.id;

  return (
    <ToastProvider>
      <div className="mx-auto flex max-w-[1440px] flex-col gap-cs-6 px-cs-4 py-cs-10 md:px-cs-10">
        <header className="flex flex-col gap-cs-3">
          <div className="flex flex-wrap items-center justify-between gap-cs-3">
            <p className="text-overline text-text-tertiary uppercase">Ops copilot · fictional online shop · session s_41c9</p>
            <Button variant="ghost" size="sm" icon={RotateCcw} showIcon label="Reset demo" onClick={onReset} />
          </div>
          <h1 className="text-display-l text-text-primary max-md:text-heading-1">{waiting === 1 ? "One action needs" : waiting === 0 ? "Nothing needs" : `${["Zero", "One", "Two", "Three", "Four"][waiting]} actions need`} your signature</h1>
          <p className="max-w-[680px] text-body-s text-text-tertiary">A live demo built only from Countersign registry components. Everything is fictional and stays in this browser tab: nothing is sent or saved.</p>
        </header>

        <RunStatusBanner
          state={waiting > 0 ? "waiting" : "completed"}
          summary={waiting > 0 ? `${waiting} ${waiting === 1 ? "action needs" : "actions need"} you, oldest waiting 3 min. The session continues after. 14 tool calls today.` : "Every proposed action has a decision. 14 tool calls today."}
          action={waiting > 0 ? { label: "Review now", variant: "secondary", onClick: () => { const next = ITEMS.find((i) => decisions[i.id] === "needs-review"); if (next) setSelected(next.id); panelRef.current?.querySelector<HTMLElement>("button")?.focus(); } } : undefined}
        />

        <div className="grid grid-cols-1 items-start gap-cs-6 lg:grid-cols-[minmax(0,1fr)_480px]">
          <div className="flex min-w-0 flex-col gap-cs-6">
            <DataFreshness status="updated" label="Customer data updated" time="14:05:12" age="2 min ago" />
            <DataTable label="Review queue" width="fill" columns={COLUMNS} rows={rows} rowKey={(r) => r.id} selectedKey={selected} onSelect={setSelected} onActivate={(k) => { setSelected(k); setFocusPanel((n) => n + 1); }} footer={`${ITEMS.length} of 14 actions today · newest first`} />
            <ToolCallCard tool="refunds.issue" status="executed" timing="840 ms" defaultExpanded input={json({ order_id: 4815, amount: 180.0, currency: "USD", reason: "item_damaged", note: "Partial refund: one item kept" })} output={json({ refund_id: "rf_3M2X", status: "succeeded", amount: 180.0 })} meta="order 4815 · edited by Sam Reyes at 14:05:02 · started 14:05:05.180 · finished 14:05:06.020 · 840 ms" />
            <DiffView editedBy="Sam Reyes" editedAt="14:05:02 · order 4815" fields={EDIT_4815} />
          </div>

          {/* On phones the review panel comes first, right after the banner (Figma: Copilot · 390). */}
          <div className="flex min-w-0 flex-col gap-cs-6 max-lg:order-first">
            <div ref={panelRef}>
              <ReviewPanel
                key={selected}
                titleAs="h2"
                state={rt.state}
                actor={item.panel.actor}
                time={item.time}
                expiry={item.panel.expiry}
                expiredAt={item.panel.expiredAt}
                title={item.panel.title}
                explanation={rt.state === "overridden" ? `Approved by Sam Reyes, overriding Refund policy · refund over $500. $620.00 against a $500.00 limit, over by $120.00.` : item.panel.explanation}
                details={item.panel.details}
                toolCall={{ name: item.tool, input: json(item.panel.input) }}
                consequence={item.panel.consequence || undefined}
                signedBy={SAM}
                signedAt={rt.signedAt}
                countdown={3}
                edited={!!rt.edited}
                diff={rt.edited ? <DiffView surface="flat" showBadge={false} editedBy="Sam Reyes" editedAt={rt.signedAt ?? ""} fields={rt.edited} /> : undefined}
                result={rt.result}
                rejectedBy="Sam Reyes"
                rejectedAt={rt.signedAt}
                rejectReason={rt.reason}
                allowOverride={item.panel.allowOverride}
                overrideReason={rt.overrideReason}
                original="Original: Rejected by Refund policy, kept on the record"
                onApprove={() => approve()}
                onEdit={() => { setEditValues({}); setEditing(true); }}
                onReject={reject}
                onCancel={cancel}
                onRun={runNow}
                onOverride={override}
                onRequestReview={requestAgain}
                onViewTimeline={() => document.querySelector<HTMLElement>("#audit-trail [tabindex='0']")?.focus()}
              />
            </div>
            <DecisionTimeline id="audit-trail" titleAs="h2" title="Decision timeline" entries={timeline.slice(0, 9)} count={`${Math.min(9, timeline.length)} of ${timeline.length + 12}`} selectedId={selectedEntry} drawSignatureFor={drawFor}
              onSelect={(e) => { const m = e.id.match(/^tl-(\w+)/); if (m && ITEMS.some((i) => i.id === m[1])) setSelected(m[1]); }}
              showMore={{ label: "Show 12 more", meta: "older entries", onClick: () => {} }} />
          </div>
        </div>
      </div>

      <SideDrawer open={editing} onOpenChange={setEditing} modal title={`Edit before running · order ${selected}`} subtitle={`${item.tool} · proposed ${item.time}`}
        footer={<><Button variant="primary" label="Approve edited version" onClick={saveEdit} /><Button variant="secondary" label="Back" onClick={() => setEditing(false)} /></>}>
        <div className="flex flex-col gap-cs-4">
          <p className="text-body-s text-text-secondary">Your edit and the original proposal are both kept. The diff shows before you approve; approving countersigns the edited version.</p>
          {(item.panel.editable ?? []).map((f) => (
            <Input key={f.field} label={f.label} prefix={f.prefix} mono={f.field === "amount"} inputMode={f.field === "amount" ? "decimal" : undefined} value={editValues[f.field] ?? f.value} onChange={(e) => setEditValues((v) => ({ ...v, [f.field]: e.target.value }))} hint={f.field === "amount" ? "Proposed: $240.00. The refund policy auto-approves up to $100.00." : "Optional. Added to the customer email."} />
          ))}
        </div>
      </SideDrawer>

      {toasts.map((t) => <Toast key={t.id} kind="executed" title={t.title} body={t.body} action={{ label: "View", onClick: () => document.querySelector<HTMLElement>("#audit-trail [tabindex='0']")?.focus() }} />)}
    </ToastProvider>
  );
}

const EDIT_4815: DiffField[] = [
  { field: "amount", before: "240.00", after: "180.00" },
  { field: "coupon", before: "\"SPRING10\"" },
  { field: "note", after: "\"Partial refund: one item kept\"" },
  { field: "currency", before: "\"USD\"", after: "\"USD\"" },
];
