import { render, waitFor } from "@testing-library/react";
import { Glyph, glyphLabel } from "@/registry/countersign/ui/glyph";
import { GLYPHS } from "@/registry/countersign/lib/glyphs";

describe("Glyph", () => {
  it("every state renders at 12, 16 and 20 px, hidden, in its role colour", () => {
    for (const state of Object.keys(GLYPHS) as (keyof typeof GLYPHS)[])
      for (const size of [12, 16, 20] as const) {
        const { container, unmount } = render(<Glyph state={state} size={size} />);
        const svg = container.querySelector("svg")!;
        expect(svg).toHaveAttribute("aria-hidden", "true");
        expect(svg).toHaveAttribute("viewBox", `0 0 ${size} ${size}`);
        expect(svg.getAttribute("class")).toContain(`text-status-${GLYPHS[state].role}-fg`);
        expect(svg.innerHTML).not.toContain("#000");
        unmount();
      }
  });
  it("exposes the state word", () => {
    expect(glyphLabel("needs-review")).toBe("Needs review");
  });
});

describe("Glyph live pulse", () => {
  it("only the running glyph carries the pulse, and only while live", async () => {
    const { container, rerender } = render(<Glyph state="running" size={20} live />);
    const svg = container.querySelector("svg")!;
    expect(svg).toHaveAttribute("data-live-pulse");
    expect(svg).toHaveAttribute("data-pulse", "on");
    expect(svg.innerHTML).toContain("var(--cs-accent-live)");
    rerender(<Glyph state="running" size={20} live={false} />);
    await waitFor(() => expect(svg).toHaveAttribute("data-pulse", "off"));
  });
  it("no other glyph uses the accent", () => {
    for (const state of Object.keys(GLYPHS) as (keyof typeof GLYPHS)[]) {
      if (state === "running") continue;
      for (const size of [12, 16, 20] as const) expect(GLYPHS[state].sizes[size]).not.toMatch(/accent|#03B4FE/i);
    }
  });
});
