import { render, screen } from "@testing-library/react";
import { OutageState } from "@/registry/countersign/ui/outage-state";
import { Button } from "@/registry/countersign/ui/button";

describe("OutageState", () => {
  it("is an alert with the Unavailable diamond and label, and its actions", () => {
    const { container } = render(<OutageState body="Risk check hasn’t responded since 13:58:40. Nothing ran." actions={<Button variant="secondary" label="Retry all 9" />} />);
    expect(screen.getByRole("alert")).toHaveTextContent("Unavailable · no decision");
    expect(container.querySelector('[data-state-glyph="unavailable"]')).toBeInTheDocument();
    expect(container.querySelector('[data-state-glyph="rejected"]')).toBeNull();
    expect(screen.getByRole("button", { name: "Retry all 9" })).toBeInTheDocument();
  });
});
