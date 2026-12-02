import { render, screen } from "@testing-library/react";
import { ExplanationCard } from "@/registry/countersign/ui/explanation-card";

const CELLS = {
  rule: { value: "max_trade_size", sub: "rule 2 of 3" },
  limit: { value: "$10,000", sub: "per trade" },
  actual: { value: "$10,469", sub: "100 × $104.69" },
  margin: { value: "+$469", sub: "4.7% over the limit", tone: "over" as const },
};

describe("ExplanationCard", () => {
  it("rejected: region labelled by the title, all four cells, rules in order with Not checked", () => {
    render(
      <ExplanationCard outcome="rejected" subject="Step 177 · SELL 100 ORBT at $104.69" time="14:05:12" title="Rejected by Risk check · Max trade size" cells={CELLS}
        checks={[{ name: "1 · Enough shares", detail: "needs 100 · holds 100", result: "passed" }, { name: "2 · Max trade size", detail: "$10,469 against $10,000", result: "failed" }, { name: "3 · Concentration", detail: "Risk check stops at the first rule that fails", result: "not-checked" }]} />,
    );
    const region = screen.getByRole("region", { name: "Rejected by Risk check · Max trade size" });
    expect(screen.getAllByRole("term").map((t) => t.textContent)).toEqual(["Rule", "Limit", "Actual", "Margin"]);
    expect(region).toHaveTextContent("+$469");
    expect(screen.getAllByRole("listitem").map((li) => li.getAttribute("data-result"))).toEqual(["passed", "failed", "not-checked"]);
    expect(screen.getByText("Not checked")).toBeInTheDocument();
  });
  it("unavailable: no cells and no rule rows, so it can't look like a rejection", () => {
    const { container } = render(<ExplanationCard outcome="unavailable" subject="Step 97 · BUY 60 ORBT proposed at $148.02" time="13:58:40" explanation="No decision. Risk check didn’t respond within 10 s, so nothing ran. This isn’t a rejection." />);
    expect(container.querySelector("dl")).toBeNull();
    expect(screen.queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByText("Unavailable · no decision")).toBeInTheDocument();
  });
});
