import { render, screen } from "@testing-library/react";
import { MetricTile } from "@/registry/countersign/ui/metric-tile";

describe("MetricTile", () => {
  it("is a group labelled by its label, with value, qualifier and delta", () => {
    render(<MetricTile label="Portfolio" value="$99,491" delta="−$509 since step 0" qualifier={{ qualifier: "simulated" }} />);
    const g = screen.getByRole("group", { name: "Portfolio" });
    expect(g).toHaveTextContent("$99,491");
    expect(g).toHaveTextContent("Simulated");
    expect(g).toHaveTextContent("−$509 since step 0");
    expect(g.innerHTML).not.toMatch(/status-(positive|negative)/);
  });
  it("not-logged never shows 0", () => {
    render(<MetricTile label="Portfolio" state="not-logged" reason="The simulator sent no portfolio value for this run." value="$0" />);
    expect(screen.getByText("Not logged")).toBeInTheDocument();
    expect(screen.queryByText("$0")).not.toBeInTheDocument();
  });
  it("loading is static and busy", () => {
    const { container } = render(<MetricTile label="Portfolio" state="loading" />);
    expect(screen.getByRole("group")).toHaveAttribute("aria-busy", "true");
    expect(container.innerHTML).not.toMatch(/animate-/);
  });
});
