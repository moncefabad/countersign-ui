import { render, screen } from "@testing-library/react";
import { DataFreshness } from "@/registry/countersign/ui/data-freshness";

describe("DataFreshness", () => {
  it("live: one pulse, the only accent, in a polite status region", () => {
    const { container } = render(<DataFreshness status="live" detail="prices stream" time="14:05:12" />);
    expect(screen.getByRole("status")).toHaveAttribute("aria-live", "polite");
    expect(container.querySelectorAll("[data-live-pulse]")).toHaveLength(1);
    expect(container.querySelector("[data-live-pulse]")).toHaveAttribute("data-pulse", "on");
    expect(screen.getByRole("status")).toHaveTextContent("prices stream · last 14:05:12");
  });
  it("updated: absolute time first, then relative age", () => {
    const { container } = render(<DataFreshness status="updated" time="14:05:12" age="2 min ago" />);
    expect(container.textContent).toBe("Updated14:05:12, 2 min ago");
  });
  it("stale uses the Stale qualifier with its age", () => {
    render(<DataFreshness status="stale" age="14 min" time="13:51:02" />);
    expect(screen.getByText("Stale · 14 min")).toBeInTheDocument();
  });
  it("unknown is never shown as a time", () => {
    const { container } = render(<DataFreshness status="unknown" time="14:05:12" />);
    expect(container.textContent).not.toContain("14:05:12");
    expect(screen.getByText("Freshness unknown: the source sent no timestamp.")).toBeInTheDocument();
  });
});
