import { render } from "@testing-library/react";
import { StateGlyph, glyphLabel } from "@/registry/countersign/ui/state-glyph";
import { GLYPHS } from "@/registry/countersign/lib/glyphs";

describe("StateGlyph", () => {
  it("every state renders at 12, 16 and 20 px, hidden, in its role colour", () => {
    for (const state of Object.keys(GLYPHS) as (keyof typeof GLYPHS)[])
      for (const size of [12, 16, 20] as const) {
        const { container, unmount } = render(<StateGlyph state={state} size={size} />);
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
