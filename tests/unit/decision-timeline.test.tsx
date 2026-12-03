import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DecisionTimeline, type TimelineEntry } from "@/registry/countersign/ui/decision-timeline";
import { person } from "@/registry/countersign/lib/decision";
import { nameRe } from "@/tests/name";

const ENTRIES: TimelineEntry[] = [
  { id: "a", state: "needs-review", summary: "refund policy · $240.00 against a $100.00 limit", meta: "expires in 28 min", amount: "$240.00" },
  { id: "b", state: "rejected", summary: "max trade size · $10,469 against $10,000", actor: "Risk check", time: "14:04:31", amount: "$10,469" },
  { id: "c", kind: "countersigned", signedBy: person("Sam Reyes"), time: "14:05:12" },
  { id: "d", kind: "grouped", state: "unavailable", range: "steps 88–96", summary: "Risk check didn’t respond. 9 proposals had no risk review; nothing ran.", meta: "13:58:40 → 13:59:52",
    entries: Array.from({ length: 9 }, (_, i) => ({ id: `d${i}`, state: "unavailable" as const, summary: "Risk check didn’t respond in 10 s", meta: `step ${88 + i}` })) },
];

describe("DecisionTimeline", () => {
  it("rows are one tab stop; ↑/↓, Home and End move; selection is aria-current", async () => {
    const onSelect = vi.fn();
    render(<DecisionTimeline entries={ENTRIES} count="4 of 19" selectedId="b" onSelect={onSelect} />);
    const rows = screen.getAllByRole("button");
    expect(rows.filter((r) => r.tabIndex === 0)).toHaveLength(1);
    const selected = screen.getByRole("button", { current: true });
    expect(selected).toHaveAccessibleName(nameRe("Rejected, max trade size · $10,469 against $10,000, Risk check · 14:04:31, $10,469"));
    selected.focus();
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getByRole("button", { name: nameRe("Approved by Sam Reyes, countersigned · 14:05:12") })).toHaveFocus();
    await userEvent.keyboard("{End}");
    expect(screen.getByRole("button", { name: /steps 88–96/ })).toHaveFocus();
    await userEvent.keyboard("{Home}{Enter}");
    expect(onSelect).toHaveBeenCalledWith(ENTRIES[0]);
  });
  it("a grouped row expands to show the steps below, indented", async () => {
    render(<DecisionTimeline entries={ENTRIES} onSelect={() => {}} />);
    const group = screen.getByRole("button", { name: /Unavailable · no decision · steps 88–96 \(9\)/ });
    expect(group).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(group);
    expect(group).toHaveAttribute("aria-expanded", "true");
    expect(screen.getAllByRole("button", { name: /Risk check didn’t respond in 10 s/ })).toHaveLength(9);
  });
  it("an override row keeps the original rejection, the reason and the countersign", () => {
    render(<DecisionTimeline entries={[{ id: "o", kind: "override", signedBy: person("Sam Reyes"), overriddenActor: "Risk check", original: "Rejected by Risk check · max trade size · $10,469 against $10,000", reason: "hedging an existing short position.", time: "14:07:30", amount: "$10,469" }]} />);
    expect(screen.getByText("Original: Rejected by Risk check · max trade size · $10,469 against $10,000")).toBeInTheDocument();
    expect(screen.getByText("Overridden · Sam Reyes")).toBeInTheDocument();
    expect(document.querySelector('[data-state-glyph="rejected"]')!.getAttribute("class")).toContain("text-text-tertiary");
  });
  it("an appended entry draws the audit line to it and is announced politely", () => {
    const { rerender } = render(<DecisionTimeline entries={ENTRIES.slice(0, 2)} />);
    rerender(<DecisionTimeline entries={[...ENTRIES.slice(0, 2), { id: "e", state: "executed", summary: "refunds.issue · succeeded in 840 ms", time: "14:05:13" }]} />);
    expect(document.querySelector('[data-audit-line="draw"]')).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("Executed, refunds.issue · succeeded in 840 ms, 14:05:13");
  });
  it("streaming: new rows arrive with the arrival motion; announcements are throttled", async () => {
    vi.useFakeTimers();
    const base: TimelineEntry[] = [{ id: "s1", state: "approved", summary: "3 of 3 rules passed", time: "14:00:01" }];
    const { rerender } = render(<DecisionTimeline streaming run={{ current: 1, total: 500 }} entries={base} />);
    const more = (n: number): TimelineEntry[] => Array.from({ length: n }, (_, i) => ({ id: `n${i}`, state: "held" as const, summary: "no signal", time: `14:00:0${i + 2}` }));
    rerender(<DecisionTimeline streaming run={{ current: 2, total: 500 }} entries={[...more(1), ...base]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Held · no action, no signal");
    rerender(<DecisionTimeline streaming run={{ current: 4, total: 500 }} entries={[...more(3), ...base]} />);
    expect(screen.getByRole("status")).toHaveTextContent("Held · no action, no signal, 14:00:02");
    await act(async () => { vi.advanceTimersByTime(4100); });
    expect(screen.getByRole("status")).toHaveTextContent("2 new decisions. Latest:");
    expect(screen.getByRole("heading", { name: "Streaming · step 4 of 500" })).toBeInTheDocument();
    vi.useRealTimers();
  });
  it("streaming: with the pointer inside, new rows queue behind a button", async () => {
    const base: TimelineEntry[] = [{ id: "s1", state: "approved", summary: "ok", time: "14:00:01" }];
    const { rerender } = render(<DecisionTimeline streaming entries={base} onSelect={() => {}} />);
    await userEvent.hover(screen.getByRole("list"));
    rerender(<DecisionTimeline streaming onSelect={() => {}} entries={[{ id: "s2", state: "held", summary: "no signal", time: "14:00:02" }, ...base]} />);
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    await userEvent.click(screen.getByRole("button", { name: /1 new decision/ }));
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
  });
});
