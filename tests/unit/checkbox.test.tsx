import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Checkbox, Switch } from "@/registry/countersign/ui/checkbox";

describe("Checkbox", () => {
  it("is labelled and toggles with Space and with a click on the label", async () => {
    const onChange = vi.fn();
    render(<Checkbox label="Notify the customer" onCheckedChange={onChange} />);
    const box = screen.getByRole("checkbox", { name: "Notify the customer" });
    expect(box).toHaveAttribute("aria-checked", "false");
    box.focus();
    await userEvent.keyboard(" ");
    expect(onChange).toHaveBeenLastCalledWith(true);
    await userEvent.click(screen.getByText("Notify the customer"));
    expect(onChange).toHaveBeenLastCalledWith(false);
  });

  it("maps checked=\"mixed\" to aria-checked=mixed", () => {
    render(<Checkbox label="All orders" checked="mixed" />);
    expect(screen.getByRole("checkbox")).toHaveAttribute("aria-checked", "mixed");
  });

  it("checked is monochrome, never ion", () => {
    render(<Checkbox label="x" checked />);
    expect(screen.getByRole("checkbox").className).toContain("data-[state=checked]:bg-text-primary");
    expect(screen.getByRole("checkbox").className).not.toContain("accent-default");
  });

  it("disabled", () => {
    render(<Checkbox label="x" disabled />);
    expect(screen.getByRole("checkbox")).toBeDisabled();
  });

  it("row is at least 24 px tall", () => {
    const { container } = render(<Checkbox label="x" />);
    expect(container.firstChild).toHaveClass("min-h-6");
  });
});

describe("Switch", () => {
  it("uses the Figma prop `on` and writes the state", async () => {
    const onOnChange = vi.fn();
    render(<Switch label="Auto-approve under $100" onOnChange={onOnChange} />);
    const sw = screen.getByRole("switch", { name: "Auto-approve under $100" });
    expect(sw).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("Off")).toBeInTheDocument();
    await userEvent.click(sw);
    expect(onOnChange).toHaveBeenCalledWith(true);
    expect(screen.getByText("On")).toBeInTheDocument();
  });

  it("controlled on=true", () => {
    render(<Switch label="x" on />);
    expect(screen.getByRole("switch")).toHaveAttribute("aria-checked", "true");
  });

  it("disabled", () => {
    render(<Switch label="x" disabled />);
    expect(screen.getByRole("switch")).toBeDisabled();
  });
});
