import { render, screen } from "@testing-library/react";
import { CountersignStroke } from "@/registry/countersign/ui/countersign-stroke";
import { agent, person, type HumanActor } from "@/registry/countersign/lib/decision";

describe("CountersignStroke", () => {
  it("shows the signer, a decorative stroke and 'countersigned by' for screen readers", () => {
    const { container } = render(<CountersignStroke signedBy={person("Sam Reyes")} signedAt="14:05:12" />);
    expect(screen.getByText("Approved by Sam Reyes")).toBeInTheDocument();
    expect(container.querySelector("[data-countersign-stroke]")).toHaveAttribute("aria-hidden", "true");
    expect(container.textContent).toContain("countersigned by Sam Reyes");
  });
  it("draws only when asked (a signature that just happened)", () => {
    const { container, rerender } = render(<CountersignStroke signedBy={person("Sam Reyes")} signedAt="14:05:12" />);
    expect(container.querySelector("[data-countersign-stroke]")).toHaveAttribute("data-countersign-stroke", "static");
    rerender(<CountersignStroke signedBy={person("Sam Reyes")} signedAt="14:05:12" draw />);
    const path = container.querySelector("path")!;
    expect(path.getAttribute("class")).toContain("cs-draw");
    expect(path.getAttribute("class")).toContain("reduce-motion:");
  });
  it("runtime guard: a non-person signer renders nothing (for JavaScript callers)", () => {
    const err = vi.spyOn(console, "error").mockImplementation(() => {});
    const { container } = render(<CountersignStroke signedBy={agent("Ops copilot") as unknown as HumanActor} signedAt="14:05:12" />);
    expect(container.innerHTML).toBe("");
    expect(err).toHaveBeenCalled();
    err.mockRestore();
  });
});
