import { render } from "@testing-library/react";
import { ConfidenceIndicator, confidenceBand } from "@/registry/countersign/ui/confidence-indicator";

describe("ConfidenceIndicator", () => {
  it("derives the band from the default thresholds", () => {
    expect(confidenceBand(0.8)).toBe("high");
    expect(confidenceBand(0.79)).toBe("medium");
    expect(confidenceBand(0.5)).toBe("medium");
    expect(confidenceBand(0.49)).toBe("low");
  });
  it("reads as number then band word, rounded to 2 decimals; meter is decorative", () => {
    const { container } = render(<ConfidenceIndicator value={0.8249} />);
    expect(container.textContent).toBe("Confidence0.82, High");
    expect(container.querySelector('[aria-hidden="true"]')!.children).toHaveLength(3);
    expect(container.innerHTML).not.toMatch(/status-|accent/);
  });
  it("low fills one segment", () => {
    const { container } = render(<ConfidenceIndicator value={0.38} />);
    expect(container.querySelectorAll(".bg-text-primary")).toHaveLength(1);
    expect(container.firstElementChild).toHaveAttribute("data-band", "low");
  });
});
