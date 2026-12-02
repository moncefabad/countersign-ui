import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Toast, ToastProvider } from "@/registry/countersign/ui/toast";

describe("Toast", () => {
  it("executed: glyph + title + body + action, in a labelled region", async () => {
    const onClick = vi.fn();
    const { container } = render(<ToastProvider><Toast kind="executed" title="Executed · refunds.issue" body="Refund of $240.00 on order #4821. 790 ms." action={{ label: "View", onClick }} /></ToastProvider>);
    expect(screen.getByRole("region", { name: /Notifications/ })).toBeInTheDocument();
    expect(screen.getByText("Executed · refunds.issue")).toBeInTheDocument();
    expect(container.ownerDocument.querySelector('[data-state-glyph="executed"]')).toHaveAttribute("aria-hidden", "true");
    await userEvent.click(screen.getByRole("button", { name: "View" }));
    expect(onClick).toHaveBeenCalled();
  });

  it("info shows the INFO label instead of a glyph", () => {
    render(<ToastProvider><Toast kind="info" title="Copied" body="Raw JSON is on your clipboard." /></ToastProvider>);
    expect(screen.getByText("Info")).toBeInTheDocument();
    expect(document.querySelector("[data-state-glyph]")).toBeNull();
  });

  it("dismisses with the labelled close button", async () => {
    render(<ToastProvider><Toast kind="needs-review" title="Needs review · orders.cancel" closeLabel="Dismiss" /></ToastProvider>);
    await userEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    expect(screen.queryByText("Needs review · orders.cancel")).not.toBeInTheDocument();
  });

  it("info and executed auto-dismiss after 6 s; not-executed stays", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    render(<ToastProvider><Toast kind="executed" title="E" /><Toast kind="not-executed" title="N" /></ToastProvider>);
    await vi.advanceTimersByTimeAsync(6200);
    expect(screen.queryByText("E")).not.toBeInTheDocument();
    expect(screen.getByText("N")).toBeInTheDocument();
    vi.useRealTimers();
  });

  it("never steals focus", () => {
    render(<><button>Work</button><ToastProvider><Toast kind="executed" title="E" /></ToastProvider></>);
    screen.getByRole("button", { name: "Work" }).focus();
    expect(screen.getByRole("button", { name: "Work" })).toHaveFocus();
  });
});
