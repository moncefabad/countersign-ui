import { render, screen } from "@testing-library/react";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { DECISION } from "@/registry/countersign/lib/decision";

describe("DecisionBadge", () => {
  it("renders the vocabulary label, the glyph and the status role", () => {
    const { container } = render(<DecisionBadge state="unavailable" />);
    expect(screen.getByText("Unavailable · no decision")).toBeInTheDocument();
    expect(container.querySelector('[data-state-glyph="unavailable"]')).toHaveAttribute("aria-hidden", "true");
    expect(container.innerHTML).toContain("bg-status-unavailable-bg");
  });
  it("sm uses the 12 px glyph", () => {
    const { container } = render(<DecisionBadge state="held" size="sm" />);
    expect(container.querySelector("svg")).toHaveAttribute("width", "12");
    expect(screen.getByText(DECISION.held.label)).toBeInTheDocument();
  });
  it("trading: Executed reads Bought or Sold with its own glyph", () => {
    const { container } = render(<DecisionBadge state="executed" trade="sell" />);
    expect(screen.getByText("Sold")).toBeInTheDocument();
    expect(container.querySelector('[data-state-glyph="executed-sell"]')).toBeInTheDocument();
  });
  it("the qualifier sits beside the pill and is read after the state", () => {
    const { container } = render(<DecisionBadge state="approved" qualifier={{ qualifier: "simulated" }} />);
    expect(container.textContent).toBe("Approved, Simulated");
  });
});
