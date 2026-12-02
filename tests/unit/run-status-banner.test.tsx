import { render, screen } from "@testing-library/react";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";

describe("RunStatusBanner", () => {
  it("running: live glyph pulse, progress as 'step n of m', one action", () => {
    const { container } = render(<RunStatusBanner state="running" summary="step 143 of 500 · 6 executed, 2 rejected" progress={{ current: 143, total: 500 }} action={{ label: "Cancel" }} />);
    expect(container.querySelector('[data-state-glyph="running"]')).toHaveAttribute("data-pulse", "on");
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuetext", "step 143 of 500");
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
  it("the pulse stops the moment the state changes", () => {
    const { container, rerender } = render(<RunStatusBanner state="running" summary="s" />);
    rerender(<RunStatusBanner state="completed" summary="500 steps · 6 executed, 2 rejected" />);
    expect(container.querySelector("[data-live-pulse]")).toBeNull();
  });
  it("announces state changes politely, not the initial state and not each step", () => {
    const { rerender } = render(<RunStatusBanner state="running" summary="step 1 of 500" />);
    const polite = screen.getByRole("status");
    expect(polite).toHaveTextContent("");
    rerender(<RunStatusBanner state="running" summary="step 2 of 500" />);
    expect(polite).toHaveTextContent("");
    rerender(<RunStatusBanner state="waiting" summary="1 action needs you. The run continues after." />);
    expect(polite).toHaveTextContent("Waiting for review. 1 action needs you. The run continues after.");
  });
  it("a fault is announced once as an alert and outlined in the fault border; Completed is never coloured", () => {
    const { container, rerender } = render(<RunStatusBanner state="running" summary="s" />);
    rerender(<RunStatusBanner state="completed-errors" summary="9 steps had no risk review because Risk check was unavailable." />);
    expect(screen.getByRole("alert")).toHaveTextContent("Completed with errors. 9 steps had no risk review");
    expect(container.firstElementChild!.className).toContain("status-fault-border");
    rerender(<RunStatusBanner state="completed" summary="500 steps" />);
    expect(screen.getByText("Completed").className).toContain("text-text-primary");
  });
  it("ready has no glyph", () => {
    const { container } = render(<RunStatusBanner state="ready" summary="Runs use synthetic prices, not market data." action={{ label: "Run" }} />);
    expect(container.querySelector("svg[data-state-glyph]")).toBeNull();
    expect(screen.getByRole("button", { name: "Run" })).toHaveAttribute("data-variant", "primary");
  });
});
