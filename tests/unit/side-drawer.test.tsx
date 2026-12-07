import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Button } from "@/registry/countersign/ui/button";
import { SideDrawer } from "@/registry/countersign/ui/side-drawer";

describe("SideDrawer", () => {
  const drawer = (props = {}) => (
    <>
      <SideDrawer trigger={<Button label="Explain step 177" />} title="Step 177 · Rejected" subtitle="run_7f2e · 14:05:12" footer={<Button variant="ghost" label="Open raw call" />} {...props}>
        <p>Rejected by Risk check.</p>
      </SideDrawer>
      <Button label="Outside" />
    </>
  );

  it("opens labelled by its title, moves focus to the title, shows subtitle and footer", async () => {
    render(drawer());
    await userEvent.click(screen.getByRole("button", { name: "Explain step 177" }));
    const d = await screen.findByRole("dialog", { name: "Step 177 · Rejected" });
    expect(screen.getByText("Step 177 · Rejected")).toHaveFocus();
    expect(d).toHaveTextContent("run_7f2e · 14:05:12");
    expect(screen.getByText("run_7f2e").className).toContain("font-cs-mono");
    expect(d).toContainElement(screen.getByRole("button", { name: "Open raw call" }));
  });

  it("non-modal by default: the page stays interactive", async () => {
    const onClick = vi.fn();
    render(<><SideDrawer defaultOpen title="T"><p>x</p></SideDrawer><button onClick={onClick}>Outside</button></>);
    await screen.findByRole("dialog");
    await userEvent.click(screen.getByRole("button", { name: "Outside" }));
    expect(onClick).toHaveBeenCalled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("Esc closes and focus returns to the trigger", async () => {
    render(drawer());
    const trigger = screen.getByRole("button", { name: "Explain step 177" });
    await userEvent.click(trigger);
    await screen.findByRole("dialog");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it("close button is labelled", async () => {
    render(<SideDrawer defaultOpen title="T" closeLabel="Close drawer"><p>x</p></SideDrawer>);
    await userEvent.click(await screen.findByRole("button", { name: "Close drawer" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
