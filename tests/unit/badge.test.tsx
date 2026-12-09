import { render, screen } from "@testing-library/react";
import { Badge, QualifierTag } from "@/registry/countersign/ui/badge";

describe("Badge and QualifierTag", () => {
  it("badge sizes: md and sm are Sans, numbers with tabular figures (v0.4: Mono is for ids and code)", () => {
    render(<><Badge label="12 tool calls" /><Badge size="sm" label="Seed 1234" /></>);
    expect(screen.getByText("12 tool calls")).toHaveAttribute("data-size", "md");
    expect(screen.getByText("1234").className).toBe("tabular-nums");
    expect(screen.getByText("1234").closest("[data-size=sm]")!.childElementCount).toBe(1); // one span, so the spaces survive the flex box
  });

  it("qualifier defaults to its name and takes specifics", () => {
    render(<><QualifierTag qualifier="simulated" /><QualifierTag qualifier="stale" text="Stale · 14 min" /><QualifierTag qualifier="low-confidence" /></>);
    expect(screen.getByText("Simulated")).toHaveAttribute("data-qualifier", "simulated");
    expect(screen.getByText("Stale · 14 min")).toBeInTheDocument();
    expect(screen.getByText("Low confidence")).toBeInTheDocument();
  });

  it("neither is coloured or focusable", () => {
    render(<><Badge label="b" /><QualifierTag qualifier="flagged" /></>);
    for (const t of ["b", "Flagged"]) {
      expect(screen.getByText(t).className).not.toMatch(/status-|accent-/);
      expect(screen.getByText(t)).not.toHaveAttribute("tabindex");
    }
  });
});
