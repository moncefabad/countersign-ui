import * as React from "react";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReviewView } from "@/registry/countersign/lib/review";
import type { PermissionTerms, PermissionView, Preview } from "@/registry/countersign/lib/review-permission";
import type { Receipt as ReceiptData } from "@/registry/countersign/lib/review-receipt";
import { SignOffPanel } from "@/registry/countersign/ui/sign-off-panel";
import { PermissionDraft, PermissionPanel } from "@/registry/countersign/ui/permission-panel";
import { Receipt } from "@/registry/countersign/ui/receipt";
import data from "@/docs/examples/stage-d-data.json";

const btn = (name: string | RegExp) => screen.getByRole("button", { name });
/** Numbers are wrapped in their own spans (mixed()), so match an element by its whole text. */
const whole = (t: string | RegExp) => (_: string, el: Element | null) => !!el && (typeof t === "string" ? el.textContent === t : t.test(el.textContent ?? "")) && !Array.from(el.children).some((c) => (typeof t === "string" ? c.textContent === t : t.test(c.textContent ?? "")));
const content = { title: "Refund order 7720", action: { name: "refunds.issue", input: {} }, facts: [{ label: "Order", value: "7720" }], policy: { name: "Refunds", signatures: 1 as const, risk: "normal" as const, undo: { minutes: 1440 } } };
const RAN: ReviewView = { id: "refund-7720", revision: 1, fingerprint: "f", state: "executed", content, proposedBy: "Support agent", needed: 1, signed: 0, mine: false, signatures: [], voided: [], outcome: "Refunded $18.00 to the card", permit: { title: "Late refunds under $50", owner: "Sam Reyes", version: 1, at: "2026-12-11T18:05:00.000Z" }, history: [] };

describe("SignOffPanel, new in 0.4", () => {
  it("a request a permission approved names it and its owner, and has no stroke", () => {
    const { container } = render(<SignOffPanel view={RAN} />);
    expect(screen.getByText(whole("Approved by the permission Late refunds under $50, owned by Sam Reyes"))).toBeInTheDocument();
    expect(container.querySelector("[data-countersign-stroke]")).toBeNull();
    expect(container.textContent).toContain("no person signed this request");
  });
  it("before it runs, a person can still reject what a permission approved", async () => {
    const u = userEvent.setup(), onReject = vi.fn();
    render(<SignOffPanel view={{ ...RAN, state: "approved", outcome: undefined }} onReject={onReject} />);
    expect(screen.getByText("It hasn’t run yet. You can still reject it.")).toBeInTheDocument();
    await u.click(btn("Reject before it runs"));
    await u.click(btn("Reject"));
    expect(onReject).toHaveBeenCalledWith(1, "");
  });
  it("one the permission couldn't approve says why, above a normal review", () => {
    render(<SignOffPanel view={{ ...RAN, state: "needs-review", permit: undefined, outcome: undefined, notPermitted: "It’s $72.40, over the $50.00 limit for one refund. A person has to review it." }} />);
    expect(screen.getByText("The permission didn’t approve this")).toBeInTheDocument();
    expect(screen.getByText(whole(/over the \$50\.00 limit/))).toBeInTheDocument();
    expect(btn("Approve")).toBeInTheDocument();
  });
  it("no Undo without the app's undo action, even when the core says it's possible: never a fake button", () => {
    render(<SignOffPanel view={RAN} undo={{ state: "available", until: "2026-12-12T18:05:00.000Z" }} />);
    expect(screen.queryByRole("button", { name: "Undo" })).toBeNull();
  });
  it("Undo asks once, showing what it will do, with a neutral Confirm; a press right after a button appears is ignored", async () => {
    vi.useFakeTimers({ toFake: ["performance"] });
    const onUndo = vi.fn();
    render(<SignOffPanel view={RAN} undo={{ state: "available", until: "2026-12-12T18:05:00.000Z", does: "Takes $18.00 back from the customer’s card." }} onUndo={onUndo} />);
    expect(screen.getByText(whole("You can undo it until 12 Dec, 18:05."))).toBeInTheDocument();
    const press = (name: string, detail = 1) => act(() => { btn(name).dispatchEvent(new MouseEvent("click", { bubbles: true, detail })); });
    press("Undo");
    expect(screen.queryByRole("button", { name: "Confirm undo" })).toBeNull(); // a double press on Approve landing here
    vi.advanceTimersByTime(600);
    press("Undo");
    expect(screen.getByRole("group", { name: "Confirm the undo" })).toHaveTextContent("Takes $18.00 back from the customer’s card.");
    expect(btn("Confirm undo").className).not.toContain("bg-action-primary"); // neutral, not the filled primary
    expect(btn("Confirm undo")).toHaveFocus();
    press("Confirm undo");
    expect(onUndo).not.toHaveBeenCalled(); // the second press of a double press on Undo
    vi.advanceTimersByTime(600);
    press("Keep it");
    expect(screen.queryByRole("button", { name: "Confirm undo" })).toBeNull();
    expect(onUndo).not.toHaveBeenCalled();
    vi.advanceTimersByTime(600);
    press("Undo", 0); // the keyboard is never ignored
    press("Confirm undo", 0);
    expect(onUndo).toHaveBeenCalledTimes(1);
    vi.useRealTimers();
  });
  it("after Confirm undo, focus lands on the undo's region, not the page; what's announced has its spaces", async () => {
    // Found in the VoiceOver walk: the confirm buttons went away and focus fell back to the page.
    const u = userEvent.setup();
    const view = { state: "available" as const, until: "2026-12-12T18:05:00.000Z", does: "Takes $18.00 back from the customer’s card." };
    const { rerender } = render(<SignOffPanel view={RAN} undo={view} onUndo={() => rerender(<SignOffPanel view={RAN} undo={{ state: "running", by: "Sam Reyes" }} onUndo={() => {}} />)} />);
    await new Promise((r) => setTimeout(r, 550));
    await u.click(btn("Undo"));
    await new Promise((r) => setTimeout(r, 550));
    await u.click(btn("Confirm undo"));
    await act(() => new Promise((r) => requestAnimationFrame(() => r(undefined))));
    expect(document.activeElement).toHaveAttribute("data-undo-region");
    expect(document.activeElement).toHaveTextContent("Undoing…");
    rerender(<SignOffPanel view={RAN} undo={{ state: "done", by: "Sam Reyes", at: "2026-12-11T18:14:00.000Z", undo: "u" }} onUndo={() => {}} />);
    expect(document.querySelector("[data-undo=done]")!.textContent).toBe("Undone by Sam Reyes · 18:14 It stays Executed and keeps its record. The undo has its own.");
  });
  it("Undo: running, done, failed with a retry, too late, someone else", () => {
    const { rerender } = render(<SignOffPanel view={RAN} undo={{ state: "running", by: "Sam Reyes" }} onUndo={() => {}} />);
    expect(btn("Undoing…")).toBeInTheDocument();
    rerender(<SignOffPanel view={RAN} undo={{ state: "done", by: "Sam Reyes", at: "2026-12-11T18:14:00.000Z", undo: "undo:refund-7720:1" }} onUndo={() => {}} />);
    expect(screen.getByText(whole("Undone by Sam Reyes · 18:14"))).toBeInTheDocument();
    expect(screen.getByText(/It stays Executed/)).toBeInTheDocument();
    rerender(<SignOffPanel view={RAN} undo={{ state: "failed", by: "Sam Reyes", at: "2026-12-11T18:14:00.000Z", error: "The card ending 0417 is closed", retry: true, until: "2026-12-12T18:05:00.000Z" }} onUndo={() => {}} />);
    expect(screen.getByRole("alert")).toHaveTextContent("The undo didn’t runThe card ending 0417 is closed. It stays Executed.");
    expect(btn("Try again")).toBeInTheDocument();
    rerender(<SignOffPanel view={RAN} undo={{ state: "too-late", reason: "Can’t undo after 1 day." }} onUndo={() => {}} />);
    expect(screen.getByText("Can’t undo after 1 day.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
    rerender(<SignOffPanel view={RAN} undo={{ state: "not-yours", reason: "Only Sam Reyes can undo it: they own the permission that approved it." }} onUndo={() => {}} />);
    expect(screen.queryByRole("button", { name: /Undo/ })).toBeNull();
  });
});

const VIEW: PermissionView = { id: "p", state: "in-force", title: "Late refunds under $50", usage: "Used 12 of 50 · $380.00 of $500.00 · ends 10 January", fullest: 0.76, covers: "refunds.issue that passed “parcel not delivered”", each: "Up to $50.00", owner: "Sam Reyes", version: 1, signed: { name: "Sam Reyes", at: "2026-12-11T18:02:00.000Z", version: 1 }, can: { sign: false, pause: true, resume: false, revoke: false, change: false }, uses: [] };

describe("PermissionPanel", () => {
  it("shows the usage, the owner's stroke, and only the actions this person may take", () => {
    const { container } = render(<PermissionPanel view={VIEW} timeZone="UTC" onPause={() => {}} onRevoke={() => {}} onResume={() => {}} />);
    expect(screen.getByText(whole("Used 12 of 50 · $380.00 of $500.00 · ends 10 January"))).toBeInTheDocument();
    expect(container.querySelectorAll("[data-countersign-stroke]")).toHaveLength(1);
    expect(btn("Pause")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Revoke" })).toBeNull(); // Dana isn't the owner
    expect(screen.getByText("Anyone can pause it. Only Sam Reyes can resume, change or revoke it. A use counts from the moment it starts, so one that’s later undone still counts.")).toBeInTheDocument();
  });
  it("near a limit, paused, revoked and a waiting version each say what happens next", () => {
    const { rerender } = render(<PermissionPanel view={{ ...VIEW, near: "$20.00 and 3 uses left" }} />);
    expect(screen.getByText("In force · near a limit")).toBeInTheDocument();
    expect(screen.getByText(/A request over what’s left comes to a person/)).toBeInTheDocument();
    rerender(<PermissionPanel view={{ ...VIEW, state: "paused", paused: { name: "Dana Okafor", at: "2026-12-11T18:40:00.000Z" }, can: { ...VIEW.can, pause: false, resume: true } }} onResume={() => {}} />);
    expect(screen.getByText(whole("Paused by Dana Okafor · 18:40"))).toBeInTheDocument();
    expect(btn("Resume")).toBeInTheDocument();
    rerender(<PermissionPanel view={{ ...VIEW, state: "revoked", revoked: { name: "Sam Reyes", at: "2026-12-12T09:14:00.000Z" }, can: { sign: false, pause: false, resume: false, revoke: false, change: false } }} />);
    expect(screen.getByText(/It can’t be turned back on/)).toBeInTheDocument();
    expect(screen.queryByText(/Anyone can pause it/)).toBeNull();
    rerender(<PermissionPanel view={{ ...VIEW, draft: { version: 2, fingerprint: "", terms: data.terms as unknown as PermissionTerms } }} />);
    expect(screen.getByText(whole("Version 2 waits for Sam Reyes’s signature"))).toBeInTheDocument();
  });
});

describe("PermissionDraft", () => {
  const terms = data.terms as unknown as PermissionTerms, preview = data.preview as unknown as Preview;
  it("lists the ones later sent back first, says it's the past, and repeats the limits and the bad ones above Sign", () => {
    render(<PermissionDraft terms={terms} preview={preview} who="the support agent" doing="issue refunds" now="2026-12-11T18:02:00.000Z" timeZone="UTC" onSign={() => {}} />);
    expect(screen.getByRole("status")).toHaveTextContent(preview.summary);
    expect(screen.getAllByText(/a look at the past, not a promise/i)).toHaveLength(2); // the label, and the caveat under the list
    const rows = screen.getByRole("list", { name: "What it would have approved" }).querySelectorAll("li");
    expect(Array.from(rows).slice(0, preview.laterSentBack).every((li) => li.textContent!.includes("Later sent back"))).toBe(true);
    expect(screen.getByText(whole(/^Your signature lets the support agent go ahead with up to 50 refunds, at most \$50\.00 each and \$500\.00 in total, until 10 January, without asking\./))).toHaveTextContent(`would also have approved the ${preview.laterSentBack} refunds that were later sent back`);
  });
  it("the note is announced with the numbers, with a space between them", () => {
    const { container } = render(<PermissionDraft terms={terms} preview={preview} note="Fix the check, not the limit." now="2026-12-11T18:02:00.000Z" timeZone="UTC" />);
    expect(container.querySelector("[role=status]")!.textContent).toBe(`${preview.summary} Fix the check, not the limit.`);
  });
  it("the limits are sliders with their value in words, and moving one changes the terms", () => {
    const onChange = vi.fn();
    render(<PermissionDraft terms={terms} preview={preview} onChange={onChange} now="2026-12-11T18:02:00.000Z" timeZone="UTC" />);
    const s = screen.getByRole("slider", { name: "Largest refund" });
    expect(s).toHaveAttribute("aria-valuetext", "$50.00");
    expect(screen.getByRole("slider", { name: "Ends" })).toHaveAttribute("aria-valuetext", "10 January");
    act(() => { const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!; set.call(s, "3000"); s.dispatchEvent(new Event("input", { bubbles: true })); });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ limits: expect.objectContaining({ perUse: 3000, total: 50000 }) }));
  });
});

describe("Receipt", () => {
  it("says it's a record, not legal proof, on screen and in its footer, and shows the permission with no signature on the refund", () => {
    const { container } = render(<Receipt receipt={data.refund as ReceiptData} />);
    expect(screen.getAllByText(/This is a record, not legal proof/).length).toBeGreaterThanOrEqual(2);
    expect(container.textContent).toContain("Approved by the permission Late refunds under $50, version 1, owned by Sam Reyes. No person signed this request");
    expect(container.textContent).toContain("Sam Reyes signed the permission");
    expect(container.querySelectorAll("[data-countersign-stroke]")).toHaveLength(1); // the permission's, not the refund's
    expect(container.querySelector("style")!.textContent).toContain("size: A4");
  });
  it("shows the signatures that no longer count, and checks its own fingerprints", async () => {
    const u = userEvent.setup();
    const { container } = render(<Receipt receipt={data.payment as ReceiptData} />);
    expect(container.textContent).toContain("Lee Park signed version 1 · no longer counts: the request changed after it");
    expect(container.querySelectorAll("[data-countersign-stroke]")).toHaveLength(2);
    await u.click(btn("Check the fingerprint"));
    expect(await screen.findByText(/^Consistent with itself\. Not checked against your records\. Anyone who edits the file can work its fingerprints out again/)).toBeInTheDocument();
  });
  it("an edited receipt says it doesn't match", async () => {
    const u = userEvent.setup(), edited = JSON.parse(JSON.stringify(data.payment)) as ReceiptData;
    edited.versions[1].content.facts[0].value = "$4,800.00";
    render(<Receipt receipt={edited} />);
    await u.click(btn("Check the fingerprint"));
    expect(await screen.findByText(/^Doesn’t match\. Version 2 was changed/)).toBeInTheDocument();
  });
});
