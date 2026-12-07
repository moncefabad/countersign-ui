import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Pencil } from "lucide-react";
import { Button, IconButton } from "@/registry/countersign/ui/button";

describe("Button", () => {
  it("renders a native button with the label and type=button", () => {
    render(<Button label="Approve refund" />);
    const b = screen.getByRole("button", { name: "Approve refund" });
    expect(b.tagName).toBe("BUTTON");
    expect(b).toHaveAttribute("type", "button");
    expect(b).toHaveAttribute("data-variant", "primary");
    expect(b).toHaveAttribute("data-size", "md");
  });

  it("maps every variant and size to the Figma names", () => {
    for (const variant of ["primary", "secondary", "ghost", "destructive"] as const)
      for (const size of ["md", "sm"] as const) {
        const { unmount } = render(<Button variant={variant} size={size} label="x" />);
        const b = screen.getByRole("button");
        expect(b).toHaveAttribute("data-variant", variant);
        expect(b.className).toContain(size === "md" ? "h-control-height-md" : "h-control-height-sm");
        unmount();
      }
  });

  it("only primary has the ink fill, and no button uses ion", () => {
    render(<><Button label="p" /><Button variant="secondary" label="s" /><Button variant="ghost" label="g" /><Button variant="destructive" label="d" /></>);
    expect(screen.getByRole("button", { name: "p" }).className).toContain("bg-action-primary");
    for (const n of ["s", "g", "d"]) expect(screen.getByRole("button", { name: n }).className).not.toContain("bg-action-primary");
    for (const n of ["p", "s", "g", "d"]) expect(screen.getByRole("button", { name: n }).className).not.toMatch(/accent-(default|hover|pressed|on-accent)/);
  });

  it("shows the trash icon on destructive by default and not elsewhere", () => {
    const { container, rerender } = render(<Button variant="destructive" label="Delete strategy" />);
    expect(container.querySelector("svg.lucide-trash-2")).toBeInTheDocument();
    rerender(<Button variant="secondary" label="Edit" />);
    expect(container.querySelector("svg")).not.toBeInTheDocument();
    rerender(<Button variant="secondary" label="Edit" icon={Pencil} showIcon />);
    expect(container.querySelector("svg.lucide-pencil")).toHaveAttribute("aria-hidden", "true");
  });

  it("loading keeps the label, sets aria-busy and blocks clicks", async () => {
    const onClick = vi.fn();
    render(<Button label="Approving…" loading onClick={onClick} />);
    const b = screen.getByRole("button", { name: "Approving…" });
    expect(b).toHaveAttribute("aria-busy", "true");
    expect(b).toHaveAttribute("aria-disabled", "true");
    await userEvent.click(b);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("disabled cannot be activated", async () => {
    const onClick = vi.fn();
    render(<Button label="Approve" disabled onClick={onClick} />);
    await userEvent.click(screen.getByRole("button"));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("activates with Enter and Space and has a visible focus style", async () => {
    const onClick = vi.fn();
    render(<Button label="Run" onClick={onClick} />);
    await userEvent.tab();
    expect(screen.getByRole("button")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    await userEvent.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
    expect(screen.getByRole("button").className).toContain("focus-visible:outline-accent-focus-ring");
  });
});

describe("IconButton", () => {
  it("requires and exposes an aria-label; the icon is hidden", () => {
    const { container } = render(<IconButton icon={Pencil} aria-label="Edit order 4815" />);
    expect(screen.getByRole("button", { name: "Edit order 4815" })).toBeInTheDocument();
    expect(container.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
  });
  it("is at least 24 px (sm) by token", () => {
    render(<IconButton icon={Pencil} aria-label="Edit" size="sm" />);
    expect(screen.getByRole("button").className).toContain("size-control-height-sm");
  });
});
