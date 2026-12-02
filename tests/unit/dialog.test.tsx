import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/registry/countersign/ui/button";
import { Dialog, DialogAction, DialogCancel, DialogClose } from "@/registry/countersign/ui/dialog";

describe("Dialog", () => {
  it("default: opens from the trigger, labelled by title and described by body; focus on the least destructive action", async () => {
    render(
      <Dialog
        trigger={<Button label="Approve refund…" />}
        title="Approve refund of $240.00?"
        body="Approve runs refunds.issue once."
        actions={<><DialogClose asChild><Button variant="secondary" label="Cancel" data-autofocus /></DialogClose><DialogClose asChild><Button label="Approve refund" /></DialogClose></>}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Approve refund…" }));
    const dlg = await screen.findByRole("dialog", { name: "Approve refund of $240.00?" });
    expect(dlg).toHaveAccessibleDescription("Approve runs refunds.issue once.");
    expect(dlg).toHaveAttribute("data-kind", "default");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
  });

  it("Esc closes and focus returns to the trigger", async () => {
    render(<Dialog trigger={<Button label="Open" />} title="T" body="B" actions={<DialogClose asChild><Button variant="secondary" label="Cancel" data-autofocus /></DialogClose>} />);
    const trigger = screen.getByRole("button", { name: "Open" });
    await userEvent.click(trigger);
    expect(await screen.findByRole("dialog")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("destructive is an alertdialog with a neutral destructive confirm", async () => {
    const onConfirm = vi.fn();
    render(
      <Dialog
        kind="destructive"
        trigger={<Button variant="destructive" label="Delete strategy" />}
        title="Delete strategy “Crossover 5/30”?"
        body="The audit records of past decisions are kept."
        actions={<><DialogCancel asChild><Button variant="secondary" label="Cancel" data-autofocus /></DialogCancel><DialogAction asChild><Button variant="destructive" label="Delete strategy" onClick={onConfirm} /></DialogAction></>}
      />,
    );
    await userEvent.click(screen.getByRole("button", { name: "Delete strategy" }));
    const dlg = await screen.findByRole("alertdialog", { name: "Delete strategy “Crossover 5/30”?" });
    expect(dlg).toHaveAttribute("data-kind", "destructive");
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    const confirm = screen.getAllByRole("button", { name: "Delete strategy" }).find((b) => dlg.contains(b))!;
    expect(confirm.className).not.toMatch(/bg-accent|status-/);
    await userEvent.click(confirm);
    expect(onConfirm).toHaveBeenCalled();
    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
  });

  it("without data-autofocus, focus starts on the first action, not the close button", async () => {
    render(<Dialog defaultOpen title="T" body="B" actions={<><DialogClose asChild><Button variant="secondary" label="Keep" /></DialogClose><DialogClose asChild><Button label="Approve" /></DialogClose></>} />);
    expect(await screen.findByRole("button", { name: "Keep" })).toHaveFocus();
  });

  it("has a labelled close button", async () => {
    render(<Dialog defaultOpen title="T" body="B" actions={null} closeLabel="Close dialog" />);
    expect(await screen.findByRole("button", { name: "Close dialog" })).toBeInTheDocument();
  });
});
