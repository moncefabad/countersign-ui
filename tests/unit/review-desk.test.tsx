import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReviewView } from "@/registry/countersign/lib/review";
import { GroupReviewPanel } from "@/registry/countersign/ui/group-review-panel";
import { deskGroup, deskRequest, inGroups, ReviewDesk, type DeskItem } from "@/registry/countersign/ui/review-desk";
import { GROUP } from "@/docs/examples/group-review-panel";
import { paymentContent } from "@/docs/demos/payment-data";

const VIEW: ReviewView = { id: "p", revision: 1, fingerprint: "f", state: "needs-review", content: paymentContent("4410"), proposedBy: "Payables agent", needed: 2, signed: 1, mine: false, signatures: [], voided: [], history: [] };
const row = (id: string, filter: DeskItem["filter"] = "review"): DeskItem => ({ id, title: `Request ${id}`, state: "needs-review", filter });
beforeAll(() => { window.matchMedia ??= (() => ({ matches: false })) as unknown as typeof window.matchMedia; });

describe("queue rows", () => {
  it("never give away the key fact, even when it's the amount", () => {
    expect(deskRequest(VIEW)).toMatchObject({ note: "1 of 2 signed", filter: "review" });
    expect(JSON.stringify(deskRequest(VIEW))).not.toContain("4410");
    const content = { ...VIEW.content, title: "Pay the invoice", amount: { value: 4800000, currency: "USD" } };
    expect(deskRequest({ ...VIEW, content }).amount).toBe("$48,000.00");
    expect(deskRequest({ ...VIEW, content: { ...content, keyFact: { question: "How much?", value: "a", choices: [{ value: "a", label: "$48,000.00" }] } } }).amount).toBeUndefined();
  });
  it("a group is one row with the ones set apart, and says when something didn't run", () => {
    expect(deskGroup(GROUP)).toMatchObject({ title: "14 refunds", note: "11 alike, 3 set apart", amount: "$654.50", filter: "review" });
    expect(inGroups([GROUP]).size).toBe(14);
    const items = GROUP.items.map((i, n) => ({ ...i, state: n ? ("executed" as const) : ("not-executed" as const) }));
    expect(deskGroup({ ...GROUP, state: "signed", record: "x", items })).toMatchObject({ note: "1 didn’t run", state: "not-executed", filter: "done" });
  });
});

it("rows stay put when requests arrive or are decided, until the person asks", async () => {
  const user = userEvent.setup(), desk = (items: DeskItem[]) => <ReviewDesk items={items} renderItem={(id) => <p>Panel {id}</p>} />;
  const ids = () => screen.getAllByRole("button").flatMap((b) => b.dataset.row ?? []);
  const { rerender } = render(desk([row("a"), row("b")]));
  rerender(desk([row("new"), row("a", "done"), row("b")]));
  expect(ids()).toEqual(["a", "b"]);
  expect(screen.getByText("Panel a")).toBeInTheDocument(); // the decided one is still open
  expect(screen.getByRole("heading")).toHaveTextContent("2 to review");
  await user.click(screen.getByRole("button", { name: "Next: Request b" }));
  expect(screen.getByText("Panel b")).toBeInTheDocument();
  expect(ids()).toEqual(["new", "b"]);
});

it("counts requests, not rows, so deciding a group never makes the number go up", async () => {
  // v0.3 counted rows: 4 before the group was decided (its 3 set-apart refunds hidden in its row), 6 after (their own rows).
  const desk = (g: typeof GROUP) => {
    const hidden = inGroups([g]), apart = g.apart.map((a) => ({ ...row(a.id), title: a.title, hidden: hidden.has(a.id) }));
    return <ReviewDesk items={[deskGroup(g), ...apart, row("deploy")]} renderItem={(id) => <p>Panel {id}</p>} />;
  };
  const { rerender } = render(desk(GROUP));
  expect(screen.getByRole("heading")).toHaveTextContent("15 to review");
  expect(screen.getByRole("button", { name: /^To review/ })).toHaveTextContent("To review 15");
  const items = GROUP.items.map((i) => ({ ...i, state: "executed" as const }));
  rerender(desk({ ...GROUP, state: "signed", record: "Sam Reyes signed 11 refunds", items }));
  expect(screen.getByRole("heading")).toHaveTextContent("4 to review"); // the 3 set apart and the deploy
  expect(screen.getByRole("button", { name: /^Done/ })).toHaveTextContent("Done 11");
});

it("on a phone, Next comes below the result, within thumb reach, not in the header", async () => {
  const phone = vi.spyOn(window, "matchMedia").mockReturnValue({ matches: true } as MediaQueryList);
  const user = userEvent.setup(), desk = (items: DeskItem[]) => <ReviewDesk items={items} renderItem={(id) => <p>Panel {id}</p>} />;
  const { rerender } = render(desk([row("a"), row("b")]));
  await user.click(screen.getAllByRole("button").find((b) => b.dataset.row === "a")!);
  rerender(desk([row("a", "done"), row("b")]));
  // Both are in the page so a resize can't strand anyone; CSS shows one. jsdom has no CSS, so check the classes.
  const [header, below] = screen.getAllByRole("button", { name: "Next: Request b" });
  expect(header.closest("[data-desk-next]")).toBeNull();
  expect(header.parentElement!.className).toContain("max-md:hidden");
  expect(below.closest("[data-desk-next]")!.className).toContain("md:hidden");
  expect(screen.getByText("Panel a").compareDocumentPosition(below) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  phone.mockRestore();
});

it("offline, the panel is told why nothing can be approved", () => {
  render(<ReviewDesk items={[row("a")]} renderItem={(_, { unavailable }) => <p>{unavailable ?? "ready"}</p>} />);
  expect(screen.getByText("ready")).toBeInTheDocument();
  const online = vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
  act(() => void window.dispatchEvent(new Event("offline")));
  expect(screen.getByText("You’re offline, so this can’t be approved now.")).toBeInTheDocument();
  online.mockRestore();
});

describe("group review panel", () => {
  const signed = { ...GROUP, state: "signed" as const, record: "Sam Reyes signed 11 refunds, $412.50 in total, and opened 3" };
  it("gives every failure its own line and adds up only what ran", () => {
    const items = GROUP.items.map((i) => (i.id === "r7706" ? { ...i, state: "not-executed" as const, note: "the card is closed" } : i.id === "r7701" ? { ...i, state: "needs-review" as const, note: "It changed after it was signed, so it won’t run" } : { ...i, state: "executed" as const }));
    render(<GroupReviewPanel view={{ ...signed, items }} />);
    const results = screen.getByRole("list", { name: "Results" });
    expect(results).toHaveTextContent("Approved, not executed: the card is closed");
    expect(results).toHaveTextContent("It changed after it was signed, so it won’t run");
    expect(results).toHaveTextContent("9 refunds ran · $352.50");
  });
  it("only repeats what the person answered, because an answer can be wrong", () => {
    const wrong = GROUP.sample.map((s) => ({ ...s, evidence: [{ label: "Carrier", value: "Delivered 2 Dec, 14:10" }], answer: "Lost" }));
    const { rerender } = render(<GroupReviewPanel view={{ ...GROUP, sample: wrong }} />);
    expect(screen.getByText("You opened 3. Your answers fit the rule.")).toHaveAttribute("role", "status"); // what a screen reader hears
    rerender(<GroupReviewPanel view={{ ...GROUP, sample: wrong.slice(0, 1) }} />);
    expect(screen.getByText("You opened 1. Your answer fits the rule.")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/they fit|it fits|fit the rule, and/i);
  });
  it("says which ones were picked at random, and which ones the person chose", () => {
    const extra = { ...GROUP.items[10], chosen: true as const };
    render(<GroupReviewPanel view={{ ...GROUP, sample: [...GROUP.sample, extra] }} />);
    expect(screen.getByText(/^Open 3 picked at random, and 1 you chose/)).toBeInTheDocument();
  });
  it("pressing the unavailable Approve says why, below the buttons, and it's announced", async () => {
    const user = userEvent.setup(), onSign = vi.fn();
    const { rerender } = render(<GroupReviewPanel view={GROUP} onSign={onSign} />);
    const approve = screen.getByRole("button", { name: "Approve 11 refunds" }), say = () => screen.getAllByRole("status").map((s) => s.textContent).join("|");
    expect(say()).not.toContain("first");
    await user.click(approve);
    expect(onSign).not.toHaveBeenCalled();
    expect(say()).toContain("Open and answer the 3 picked refunds first.");
    expect(approve.compareDocumentPosition(screen.getByText("Open and answer the 3 picked refunds first.")) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    rerender(<GroupReviewPanel view={{ ...GROUP, sample: [GROUP.sample[0], GROUP.sample[1], { ...GROUP.sample[2], evidence: [{ label: "Carrier", value: "Lost" }], answer: "Lost" }] }} onSign={onSign} />);
    expect(say()).toContain("Open and answer 2 more first.");
    rerender(<GroupReviewPanel view={GROUP} unavailable="You’re offline, so this can’t be approved now." onSign={onSign} />);
    await user.click(screen.getByRole("button", { name: "Approve 11 refunds" }));
    expect(say()).toContain("You’re offline, so this can’t be approved now.");
  });
  it("Send back with no reason says what to write, and it's announced", async () => {
    const user = userEvent.setup(), onSendBack = vi.fn();
    render(<GroupReviewPanel view={GROUP} onSendBack={onSendBack} />);
    await user.click(screen.getByRole("button", { name: "Send all back" }));
    await user.click(screen.getByRole("button", { name: "Send 11 back" }));
    expect(onSendBack).not.toHaveBeenCalled();
    const field = screen.getByRole("textbox");
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Write what’s wrong, or what should change.");
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain("Write what’s wrong, or what should change.");
    await user.type(field, "Check the tracking feed");
    expect(field).not.toHaveAttribute("aria-invalid");
    await user.keyboard("{Enter}");
    expect(onSendBack).toHaveBeenCalledWith("Check the tracking feed");
  });
  it("signs only what's still ticked, and not before the sample is answered", async () => {
    const user = userEvent.setup(), onSign = vi.fn(), done = GROUP.sample.map((s) => ({ ...s, evidence: [{ label: "Carrier", value: "Lost" }], answer: "Lost" }));
    const { rerender } = render(<GroupReviewPanel view={GROUP} onSign={onSign} />);
    await user.click(screen.getByRole("button", { name: "Approve 11 refunds" }));
    expect(onSign).not.toHaveBeenCalled();
    rerender(<GroupReviewPanel view={{ ...GROUP, sample: done }} onSign={onSign} />);
    await user.click(screen.getByText(/^All/));
    await user.click(screen.getByRole("checkbox", { name: "Refund order 7701" }));
    expect(screen.getByText(/Your signature will cover/)).toHaveTextContent("10 refunds, $394.50 in total");
    await user.click(screen.getByRole("button", { name: "Approve 10 refunds" }));
    expect(onSign.mock.calls[0][0]).toHaveLength(10);
  });
});
