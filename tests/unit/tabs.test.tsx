import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Tab, Tabs, TabsList, TabsPanel } from "@/registry/countersign/ui/tabs";

function Demo() {
  return (
    <Tabs defaultValue="timeline">
      <TabsList aria-label="Run views">
        <Tab value="timeline" label="Timeline" count={500} />
        <Tab value="rejected" label="Rejected" count={2} />
        <Tab value="problems" label="Problems" count={0} disabled />
        <Tab value="raw" label="Raw messages" />
      </TabsList>
      <TabsPanel value="timeline">Timeline panel</TabsPanel>
      <TabsPanel value="rejected">Rejected panel</TabsPanel>
      <TabsPanel value="problems">Problems panel</TabsPanel>
      <TabsPanel value="raw">Raw panel</TabsPanel>
    </Tabs>
  );
}

describe("Tabs", () => {
  it("renders tablist, tabs with counts and the selected panel", () => {
    render(<Demo />);
    expect(screen.getByRole("tablist", { name: "Run views" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /^Timeline,\s?500$/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Timeline panel");
  });

  it("counts render in Mono; zero-count tab stays visible but disabled", () => {
    render(<Demo />);
    expect(screen.getByText("500").className).toContain("font-cs-mono");
    expect(screen.getByRole("tab", { name: /^Problems,\s?0$/ })).toBeDisabled();
  });

  it("arrow keys move between tabs and skip disabled ones", async () => {
    render(<Demo />);
    await userEvent.click(screen.getByRole("tab", { name: /^Timeline,\s?500$/ }));
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: /^Rejected,\s?2$/ })).toHaveFocus();
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Rejected panel");
    await userEvent.keyboard("{ArrowRight}");
    expect(screen.getByRole("tab", { name: "Raw messages" })).toHaveFocus();
    await userEvent.keyboard("{Home}");
    expect(screen.getByRole("tab", { name: /^Timeline,\s?500$/ })).toHaveFocus();
  });

  it("showCount=false hides the count", () => {
    render(<Tabs defaultValue="a"><TabsList aria-label="x"><Tab value="a" label="A" count={3} showCount={false} /></TabsList></Tabs>);
    expect(screen.getByRole("tab", { name: "A" })).toBeInTheDocument();
  });

  it("selected and unselected labels use the two tones that differ by 3:1, not an outline or ion", () => {
    render(<Demo />);
    const cls = screen.getByRole("tab", { name: /^Timeline,\s?500$/ }).className;
    expect(cls).toContain("text-text-unselected");
    expect(cls).toContain("data-[state=active]:text-text-primary");
    expect(cls).not.toContain("inset-ring");
    expect(cls).not.toContain("accent-default");
  });
});
