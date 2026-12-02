import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Select } from "@/registry/countersign/ui/select";

const OPTIONS = [
  { value: "strict", label: "Strict", detail: "$5,000 cap" },
  { value: "default", label: "Default", detail: "$10,000 cap" },
  { value: "loose", label: "Loose", detail: "$25,000 cap" },
];

describe("Select", () => {
  it("renders a labelled combobox showing the value", () => {
    render(<Select label="Risk policy" options={OPTIONS} defaultValue="default" />);
    const trigger = screen.getByRole("combobox", { name: "Risk policy" });
    expect(trigger).toHaveTextContent("Default");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("shows the placeholder when empty", () => {
    render(<Select label="Risk policy" options={OPTIONS} placeholder="Choose a policy" />);
    expect(screen.getByRole("combobox")).toHaveTextContent("Choose a policy");
  });

  it("opens from the keyboard and selects with Enter", async () => {
    const onValueChange = vi.fn();
    render(<Select label="Risk policy" options={OPTIONS} defaultValue="default" onValueChange={onValueChange} />);
    screen.getByRole("combobox").focus();
    await userEvent.keyboard("{Enter}");
    expect(await screen.findByRole("listbox")).toBeInTheDocument();
    expect(screen.getByRole("option", { name: /Default/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.click(screen.getByRole("option", { name: /Loose/ }));
    expect(onValueChange).toHaveBeenCalledWith("loose");
  });

  it("error links the message and sets aria-invalid", () => {
    render(<Select label="Risk policy" options={OPTIONS} error="Choose a policy before running." />);
    const trigger = screen.getByRole("combobox");
    expect(trigger).toHaveAttribute("aria-invalid", "true");
    expect(trigger).toHaveAccessibleDescription("Choose a policy before running.");
  });

  it("disabled", () => {
    render(<Select label="Risk policy" options={OPTIONS} disabled />);
    expect(screen.getByRole("combobox")).toBeDisabled();
  });
});
