import { render, screen } from "@testing-library/react";
import { Card } from "@/registry/countersign/ui/card";

describe("Card", () => {
  it("renders each surface", () => {
    for (const surface of ["base", "raised", "inset"] as const) {
      const { container, unmount } = render(<Card surface={surface}>x</Card>);
      expect(container.firstChild).toHaveAttribute("data-surface", surface);
      expect((container.firstChild as HTMLElement).className).toContain(`bg-surface-${surface}`);
      unmount();
    }
  });

  it("title is a heading; titleAs sets the level", () => {
    render(<Card title="Explanation" titleAs="h2">x</Card>);
    expect(screen.getByRole("heading", { level: 2, name: "Explanation" })).toBeInTheDocument();
  });

  it("region=true makes a labelled landmark", () => {
    render(<Card title="Raw response" region>x</Card>);
    expect(screen.getByRole("region", { name: "Raw response" })).toBeInTheDocument();
  });

  it("uses Compact panel padding tokens", () => {
    const { container } = render(<Card>x</Card>);
    expect((container.firstChild as HTMLElement).className).toContain("p-panel-pad");
  });
});
