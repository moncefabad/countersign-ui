import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PreflightCheck, preflightResult, type PreflightItem } from "@/registry/countersign/ui/preflight-check";

const WARN: PreflightItem = {
  id: "cap", severity: "warning", title: "Most BUYs will be rejected.",
  detail: "With 100 shares and a $10,000 cap, any BUY above $100.00 is over the cap.",
  fixes: [
    { id: "q66", label: "Set quantity to 66", math: "66 × $151.50 = $9,999, so each trade stays under the $10,000 cap up to $151.50.", appliedDetail: "Quantity set to 66.", runLabel: "Run with quantity 66" },
    { id: "cap15", label: "Raise cap to $15,000", math: "100 × $150.00 = $15,000.", appliedDetail: "Cap raised to $15,000.", runLabel: "Run with a $15,000 cap" },
  ],
};
const BLOCK: PreflightItem = { id: "cash", severity: "blocking", title: "Every BUY will be rejected for insufficient cash.", detail: "One trade costs $12,000.", fixes: [{ id: "q80", label: "Set quantity to 80", appliedDetail: "Quantity set to 80.", runLabel: "Run with quantity 80" }] };

describe("PreflightCheck", () => {
  it("derives the Figma result", () => {
    expect(preflightResult([WARN], {})).toBe("warnings");
    expect(preflightResult([WARN], { cap: "q66" })).toBe("fix-chosen");
    expect(preflightResult([BLOCK], {})).toBe("blocking");
    expect(preflightResult([], {})).toBe("clear");
  });
  it("warnings: no primary, only a neutral ghost Run anyway with its reason", () => {
    render(<PreflightCheck items={[WARN]} checkCount={4} />);
    const anyway = screen.getByRole("button", { name: "Run anyway" });
    expect(anyway).toHaveAttribute("data-variant", "ghost");
    expect(anyway).toHaveAccessibleDescription("Choose a fix above to run with it, or run with your current settings.");
    expect(document.querySelector('[data-variant="primary"]')).toBeNull();
  });
  it("choosing a fix shows the new value with Undo (focused) and a primary naming the fix", async () => {
    const onRun = vi.fn();
    render(<PreflightCheck items={[WARN]} checkCount={4} onRun={onRun} />);
    await userEvent.click(screen.getByRole("button", { name: "Set quantity to 66" }));
    expect(screen.getByRole("listitem")).toHaveTextContent("Quantity set to 66.");
    expect(screen.getByRole("button", { name: "Undo: Set quantity to 66" })).toHaveFocus();
    await userEvent.click(screen.getByRole("button", { name: "Run with quantity 66" }));
    expect(onRun).toHaveBeenCalledWith({ cap: "q66" });
    await userEvent.click(screen.getByRole("button", { name: "Undo: Set quantity to 66" }));
    expect(screen.getByRole("button", { name: "Set quantity to 66" })).toHaveFocus();
  });
  it("blocking: no run buttons until a fix is chosen; severity read first", () => {
    render(<PreflightCheck items={[BLOCK]} checkCount={4} />);
    expect(screen.queryByRole("button", { name: /Run/ })).toBeNull();
    expect(screen.getByText("Choose a fix above to run. These settings can’t run.")).toBeInTheDocument();
    expect(screen.getByRole("listitem").textContent!.startsWith("Blocks the run")).toBe(true);
  });
  it("maths numbers are Geist Mono", () => {
    const { container } = render(<PreflightCheck items={[WARN]} checkCount={4} />);
    expect(Array.from(container.querySelectorAll(".font-cs-mono")).map((e) => e.textContent)).toContain("$9,999");
  });
});
