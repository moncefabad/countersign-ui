import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToolCallCard } from "@/registry/countersign/ui/tool-call-card";

const INPUT = { order_id: 4821, amount: 240, currency: "USD" };

describe("ToolCallCard", () => {
  it("disclosure toggles with aria-expanded; status word read with the tool name", async () => {
    render(<ToolCallCard tool="refunds.issue" status="executed" timing="840 ms" input={INPUT} output={{ status: "succeeded" }} />);
    expect(screen.getByRole("group", { name: "Tool call refunds.issue, Executed" })).toBeInTheDocument();
    const toggle = screen.getByRole("button", { name: /^refunds\.issue/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByText("Input")).toBeVisible();
  });
  it("raw JSON is one click away and JSON is never syntax-coloured", async () => {
    render(<ToolCallCard tool="refunds.issue" status="executed" input={INPUT} output={{ status: "succeeded" }} defaultExpanded />);
    await userEvent.click(screen.getByRole("tab", { name: "Raw JSON" }));
    const raw = screen.getByLabelText("refunds.issue raw JSON");
    expect(raw.textContent).toContain('"tool":"refunds.issue"');
    expect(raw.querySelectorAll("span")).toHaveLength(0);
  });
  it("error: Approved, not executed with the error output and the explanation", () => {
    const { container } = render(<ToolCallCard tool="refunds.issue" status="not-executed" input={INPUT} error={{ code: "card_expired" }} explanation="Approved, but it didn’t run: the card on file expired." defaultExpanded />);
    expect(screen.getByText("Approved, not executed")).toBeInTheDocument();
    expect(screen.getByText("Output · error")).toBeInTheDocument();
    expect(container.querySelector('[data-state-glyph="not-executed"]')).toBeInTheDocument();
  });
  it("running never shows Executed", () => {
    render(<ToolCallCard tool="refunds.issue" status="running" timing="1.2 s so far" defaultExpanded />);
    expect(screen.queryByText("Executed")).toBeNull();
    expect(screen.getByText(/Nothing is shown as done until it does/)).toBeInTheDocument();
  });
  it("copy button has a name", () => {
    render(<ToolCallCard tool="refunds.issue" status="executed" />);
    expect(screen.getByRole("button", { name: "Copy raw JSON of refunds.issue" })).toBeInTheDocument();
  });
});
