import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Info } from "lucide-react";
import { IconButton } from "@/registry/countersign/ui/button";
import { Tooltip } from "@/registry/countersign/ui/tooltip";

describe("Tooltip", () => {
  it("shows on focus and describes the trigger", async () => {
    render(<Tooltip text="Value of the trade at execution: quantity × price."><IconButton icon={Info} aria-label="What is trade value?" /></Tooltip>);
    await userEvent.tab();
    const tip = await screen.findByRole("tooltip");
    expect(tip).toHaveTextContent("Value of the trade at execution: quantity × price.");
    expect(screen.getByRole("button", { name: "What is trade value?" })).toHaveAccessibleDescription("Value of the trade at execution: quantity × price.");
  });

  it("Esc dismisses and focus stays on the trigger", async () => {
    render(<Tooltip text="One sentence."><button>Trigger</button></Tooltip>);
    await userEvent.tab();
    await screen.findByRole("tooltip");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Trigger" })).toHaveFocus();
  });

  it("waits 500 ms on hover by default", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<Tooltip text="Later"><button>Hover me</button></Tooltip>);
    await user.hover(screen.getByRole("button"));
    expect(screen.queryByRole("tooltip")).not.toBeInTheDocument();
    await act(async () => { vi.advanceTimersByTime(520); });
    expect(await screen.findByRole("tooltip")).toBeInTheDocument();
    vi.useRealTimers();
  });
});
