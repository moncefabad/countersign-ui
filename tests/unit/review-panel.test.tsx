import * as React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ReviewPanel, type ReviewState } from "@/registry/countersign/ui/review-panel";
import { person } from "@/registry/countersign/lib/decision";

const SAM = person("Sam Reyes");
const BASE = { actor: "Ops copilot", time: "14:02:11", expiry: "expires in 28 min", title: "Send refund of $240 to order #4821", explanation: "Needs review · refund policy. $240.00 against a $100.00 auto-approve limit.", toolCall: { name: "refunds.issue", input: { order_id: 4821 } }, consequence: "Approve runs refunds.issue once." };

function Flow({ countdown = 3, onRun = () => {} }: { countdown?: number; onRun?: () => void }) {
  const [state, setState] = React.useState<ReviewState>("needs-review");
  const [reason, setReason] = React.useState("");
  return (
    <ReviewPanel {...BASE} state={state} signedBy={SAM} signedAt="14:05:12" countdown={countdown} rejectedBy="Sam Reyes" rejectedAt="14:05:40" rejectReason={reason}
      onApprove={() => setState("approved")} onCancel={() => setState("needs-review")} onReject={(r) => { setReason(r); setState("rejected"); }} onRun={() => { onRun(); setState("executed"); }} result="Ran at 14:05:15." />
  );
}

describe("ReviewPanel", () => {
  it("always offers Approve, Edit before running, Reject in that order, after the consequence", () => {
    render(<ReviewPanel {...BASE} state="needs-review" />);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Approve", "Edit before running", "Reject"]);
    expect(screen.getByRole("region", { name: BASE.title })).toBeInTheDocument();
  });
  it("approveUnavailable: Approve keeps its place but is unavailable and explained; Edit before running is the primary", async () => {
    const onApprove = vi.fn(), onEdit = vi.fn();
    const why = "policy allows production migrations only 22:00–06:00 UTC. Use Edit before running to schedule it.";
    render(<ReviewPanel {...BASE} state="needs-review" approveUnavailable={why} onApprove={onApprove} onEdit={onEdit} />);
    expect(screen.getAllByRole("button").map((b) => b.textContent)).toEqual(["Approve", "Edit before running", "Reject"]);
    const approve = screen.getByRole("button", { name: "Approve" });
    expect(approve).toHaveAttribute("aria-disabled", "true");
    expect(approve).not.toBeDisabled(); // still focusable, so the reason can be reached
    expect(approve).toHaveAccessibleDescription(`Approve is unavailable: ${why}`);
    expect(approve).not.toHaveAttribute("data-variant", "primary");
    expect(screen.getByRole("button", { name: "Edit before running" })).toHaveAttribute("data-variant", "primary");
    const user = userEvent.setup();
    await user.click(approve);
    expect(onApprove).not.toHaveBeenCalled();
    await user.click(screen.getByRole("button", { name: "Edit before running" }));
    expect(onEdit).toHaveBeenCalledTimes(1);
  });
  it("approve: focus moves to Cancel, the countdown is announced, the stroke draws, then it runs", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onRun = vi.fn();
    render(<Flow onRun={onRun} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("button", { name: "Approve" }));
    expect(screen.getByRole("button", { name: "Cancel before it runs" })).toHaveFocus();
    expect(screen.getByRole("status")).toHaveTextContent("Runs in 3 seconds. You can cancel until it runs.");
    expect(screen.getByText(/countersigned by Sam Reyes/)).toBeInTheDocument();
    expect(document.querySelector("[data-countersign-stroke]")).toHaveAttribute("data-countersign-stroke", "draw");
    await act(async () => { vi.advanceTimersByTime(3100); });
    expect(onRun).toHaveBeenCalledTimes(1);
    expect(screen.getByText("Ran at 14:05:15.")).toHaveFocus();
    vi.useRealTimers();
  });
  it("cancel before it runs returns to review with focus on Approve, and nothing runs", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const onRun = vi.fn();
    render(<Flow onRun={onRun} />);
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    await user.click(screen.getByRole("button", { name: "Approve" }));
    await user.click(screen.getByRole("button", { name: "Cancel before it runs" }));
    expect(screen.getByRole("button", { name: "Approve" })).toHaveFocus();
    await act(async () => { vi.advanceTimersByTime(4000); });
    expect(onRun).not.toHaveBeenCalled();
    vi.useRealTimers();
  });
  it("reject with a reason: the reason field takes focus, then focus moves to the decision line", async () => {
    render(<Flow />);
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    const field = screen.getByLabelText("Reason (optional)");
    await vi.waitFor(() => expect(field).toHaveFocus());
    await userEvent.type(field, "Duplicate of refund rf_2P1A.");
    await userEvent.click(screen.getByRole("button", { name: "Reject" }));
    expect(screen.getByText("Rejected by Sam Reyes · 14:05:40")).toHaveFocus();
    expect(screen.getByText("Reason: Duplicate of refund rf_2P1A.")).toBeInTheDocument();
  });
  it("Esc never approves", async () => {
    const onApprove = vi.fn();
    render(<ReviewPanel {...BASE} state="needs-review" onApprove={onApprove} />);
    screen.getByRole("button", { name: "Approve" }).focus();
    await userEvent.keyboard("{Escape}");
    expect(onApprove).not.toHaveBeenCalled();
  });
  it("approving: loading primary, other actions disabled", () => {
    render(<ReviewPanel {...BASE} state="approving" />);
    expect(screen.getByRole("button", { name: "Approving…" })).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "Edit before running" })).toBeDisabled();
  });
  it("expired offers Request review again", () => {
    render(<ReviewPanel {...BASE} state="expired" expiredAt="expired 14:32:11" consequence="Expired after 30 min with no review. Nothing ran." />);
    expect(screen.getByRole("button", { name: "Request review again" })).toBeInTheDocument();
    expect(screen.getByText("Expired")).toBeInTheDocument();
  });
  it("executed keeps the panel with the result and links", () => {
    render(<ReviewPanel {...BASE} state="executed" signedBy={SAM} signedAt="14:08:12" result="Ran at 14:08:15." onViewTimeline={() => {}} onOpenRaw={() => {}} />);
    expect(screen.getByText("Executed")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "View in timeline" })).toBeInTheDocument();
    expect(screen.getByText(/countersigned by Sam Reyes/)).toBeInTheDocument();
  });
});

describe("ReviewPanel Figma-named states", () => {
  it("rejecting opens the reason form with Approve and Edit disabled", () => {
    render(<ReviewPanel {...BASE} state="rejecting" />);
    expect(screen.getByLabelText("Reason (optional)")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Back" })).toBeInTheDocument();
  });
  it("approved-edited shows the Edited badge, the diff and 'Edited and approved by'", () => {
    render(<ReviewPanel {...BASE} state="approved-edited" signedBy={SAM} signedAt="14:05:12" diff={<p>diff here</p>} />);
    expect(screen.getByText("Edited before running")).toBeInTheDocument();
    expect(screen.getByText("diff here")).toBeInTheDocument();
    expect(screen.getByText("Edited and approved by Sam Reyes")).toBeInTheDocument();
  });
});
