import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Input } from "@/registry/countersign/ui/input";

describe("Input", () => {
  it("is labelled and links the hint with aria-describedby", () => {
    render(<Input label="Max trade size" hint="Risk check rejects any single trade worth more than this." />);
    const input = screen.getByRole("textbox", { name: "Max trade size" });
    expect(input).toHaveAccessibleDescription("Risk check rejects any single trade worth more than this.");
    expect(input).not.toHaveAttribute("aria-invalid");
  });

  it("error replaces the hint, sets aria-invalid and the error state", () => {
    const { container } = render(<Input label="Max trade size" hint="hint" error="Must be more than $0." />);
    const input = screen.getByRole("textbox");
    expect(input).toHaveAttribute("aria-invalid", "true");
    expect(input).toHaveAccessibleDescription("Must be more than $0.");
    expect(screen.queryByText("hint")).not.toBeInTheDocument();
    expect(container.firstChild).toHaveAttribute("data-state", "error");
  });

  it("includes the spoken unit in the name; prefix and suffix are visual only", () => {
    render(<Input label="Max trade size" prefix="$" suffix="USD" unitLabel="US dollars" />);
    expect(screen.getByRole("textbox", { name: "Max trade size, US dollars" })).toBeInTheDocument();
    expect(screen.getByText("$")).toHaveAttribute("aria-hidden", "true");
    expect(screen.getByText("USD")).toHaveAttribute("aria-hidden", "true");
  });

  it("values are Mono by default", () => {
    render(<Input label="Timeout" defaultValue="10000" />);
    expect(screen.getByRole("textbox").className).toContain("font-cs-mono");
  });

  it("showLabel=false keeps the accessible name", () => {
    render(<Input label="Seed" showLabel={false} />);
    expect(screen.getByRole("textbox", { name: "Seed" })).toBeInTheDocument();
    expect(screen.getByText("Seed")).toHaveClass("sr-only");
  });

  it("disabled and read-only states", async () => {
    const { unmount, container } = render(<Input label="Seed" defaultValue="1234" disabled />);
    expect(screen.getByRole("textbox")).toBeDisabled();
    expect(container.firstChild).toHaveAttribute("data-state", "disabled");
    unmount();
    render(<Input label="Run ID" defaultValue="run_7f2e" readOnly />);
    await userEvent.type(screen.getByRole("textbox"), "x");
    expect(screen.getByRole("textbox")).toHaveValue("run_7f2e");
  });

  it("accepts typing", async () => {
    render(<Input label="Strategy name" mono={false} />);
    await userEvent.type(screen.getByRole("textbox"), "Crossover 5/30");
    expect(screen.getByRole("textbox")).toHaveValue("Crossover 5/30");
  });
});
