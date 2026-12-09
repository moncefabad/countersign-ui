import * as React from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SignOffHistory, SignOffPanel } from "@/registry/countersign/ui/sign-off-panel";
import type { ReviewView } from "@/registry/countersign/lib/review";
import { paymentContent } from "@/docs/demos/payment-data";

const VIEW: ReviewView = { id: "p", revision: 1, fingerprint: "f1", state: "needs-review", content: paymentContent("4410"), proposedBy: "Payables agent", needed: 2, signed: 1, mine: false, signatures: [], voided: [], history: [] };
const V2: ReviewView = { ...VIEW, revision: 2, fingerprint: "f2", signed: 0, content: paymentContent("7731"), voided: [{ name: "Sam Reyes", at: "2026-12-10T14:44:00Z", revision: 1 }] };
const btn = (name: string | RegExp) => screen.getByRole("button", { name });
const setup = (view = VIEW, props = {}) => { const on = { onSign: vi.fn(), onReject: vi.fn(), onSendBack: vi.fn(), onWithdraw: vi.fn() }; const u = userEvent.setup(); const r = render(<SignOffPanel view={view} approveLabel="Approve payment" {...on} {...props} />); return { ...on, u, ...r, show: (v: ReviewView, more = {}) => r.rerender(<SignOffPanel view={v} approveLabel="Approve payment" {...on} {...more} />) }; };

describe("SignOffPanel: ask first, then show", () => {
  it("hides the key fact until an answer, and Approve says why it's unavailable", async () => {
    const { u, onSign, container } = setup();
    expect(screen.getByText("Shown after you answer")).toBeInTheDocument();
    expect(within(container.querySelector("dl")!).queryByText(/4410/)).toBeNull();
    expect(container.textContent).not.toContain("The request says");
    expect(btn("Approve payment")).toHaveAttribute("aria-disabled", "true");
    expect(btn("Approve payment")).toHaveAccessibleDescription("Pick what you expect. Then you’ll see what the request says.");
    await u.click(btn("Approve payment"));
    expect(onSign).not.toHaveBeenCalled();
  });
  it("same: signs the version and fingerprint that were shown, with the answer", async () => {
    const { u, onSign } = setup();
    await u.click(btn(/^Ending 4410/));
    expect(btn(/^Ending 4410/)).toHaveAccessibleName(/You and the request/);
    await u.click(btn("Approve payment"));
    expect(onSign).toHaveBeenCalledWith({ revision: 1, fingerprint: "f1", answer: { picked: "4410", firstPick: undefined } });
  });
  it("different: can't approve, Send back is the primary, and the first pick is kept if they pick again", async () => {
    const { u, onSign } = setup();
    await u.click(btn(/^Ending 2096/));
    expect(screen.getByText(/^Different\. The request says: Ending 4410\./)).toBeInTheDocument();
    expect(btn("Approve payment")).toHaveAttribute("aria-disabled", "true");
    expect(btn("Send back")).toHaveAttribute("data-variant", "primary");
    await u.click(btn(/^Ending 4410/));
    await u.click(btn("Approve payment"));
    expect(onSign.mock.calls[0][0].answer).toEqual({ picked: "4410", firstPick: "2096" });
  });
  it("not sure: shows the facts and lets them decide", async () => {
    const { u } = setup();
    await u.click(btn(/^I’m not sure/));
    expect(screen.getByText("The request says: Ending 4410. Decide now, or send it back.")).toBeInTheDocument();
    expect(btn("Approve payment")).not.toHaveAttribute("aria-disabled");
  });
  it("by keyboard, moving through the answers doesn't pick one", async () => {
    const { u } = setup();
    await u.tab(); await u.tab(); await u.keyboard("{ArrowDown}");
    expect(btn(/^Ending 4410/)).toHaveFocus();
    expect(screen.getByText("Shown after you answer")).toBeInTheDocument();
    await u.keyboard(" ");
    expect(btn(/^Ending 4410/)).toHaveAttribute("aria-pressed", "true");
  });
});

describe("SignOffPanel: a new key fact", () => {
  it("shows the change at once; not confirmed can't be approved; confirmed is saved", async () => {
    const { u, onSign } = setup(V2);
    expect(screen.getByText("ending 7731")).toBeInTheDocument();
    expect(screen.getByText("From an email. Never paid before.")).toBeInTheDocument();
    await u.click(btn("Not confirmed"));
    expect(btn("Approve payment")).toHaveAttribute("aria-disabled", "true");
    expect(btn("Send back")).toHaveAttribute("data-variant", "primary");
    await u.click(btn("Called the number on file"));
    await u.click(btn("Approve payment"));
    expect(onSign).toHaveBeenCalledWith({ revision: 2, fingerprint: "f2", answer: { confirmation: "phone" } });
  });
});

describe("SignOffPanel: it changes while open", () => {
  it("keeps the old version still, clears the answer, keeps focus, and can't be signed", async () => {
    const { u, show, onSign, onReject } = setup();
    await u.click(btn(/^Ending 4410/));
    btn("Approve payment").focus();
    const focused = document.activeElement;
    show(V2);
    expect(document.activeElement).toBe(focused);
    expect(screen.queryByText("ending 7731")).toBeNull();
    expect(screen.getByText("You’re looking at version 1. It can’t be signed any more.")).toBeInTheDocument();
    expect(screen.getByText("This request changed. The signature on it no longer counts. Version 2 is ready to show.")).toHaveAttribute("role", "status");
    expect(screen.getByRole("region")).toHaveTextContent("0 of 2 signed");
    await u.click(btn("Approve payment")); await u.click(btn("Reject")); await u.click(btn(/^Ending 4410/));
    expect(onSign).not.toHaveBeenCalled(); expect(onReject).not.toHaveBeenCalled();
    expect(screen.queryByRole("textbox")).toBeNull();
    await u.click(btn("Show version 2"));
    expect(screen.getByText("ending 7731")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Pay $48,000.00 to Ostrel Packaging" })).toHaveFocus();
  });
  it("marks a signature on the old version at once, in words and not only in colour", () => {
    const signed: ReviewView = { ...VIEW, mine: true, signatures: [{ name: "Sam Reyes", at: "2026-12-10T14:44:00Z" }] };
    const { show, container } = setup(signed);
    expect(screen.getByRole("list", { name: "Signatures" })).toHaveTextContent("Sam Reyes signed14:44");
    show(V2);
    expect(screen.getByRole("list", { name: "Signatures" })).toHaveTextContent("Sam Reyes signedno longer counts");
    expect(container.querySelector("[data-countersign-stroke]")).toHaveClass("text-text-tertiary");
    expect(screen.getByRole("region")).toHaveTextContent("0 of 2 signed");
    expect(screen.getByText("Nothing has run.")).toBeInTheDocument();
    expect(screen.getByText("This request changed. Your signature no longer counts. Version 2 is ready to show.")).toHaveAttribute("role", "status");
    expect(screen.queryByText("ending 7731")).toBeNull(); // the old facts stay still
  });
  it("says so when the older version ran while this one was open", () => {
    const { show } = setup(V2);
    show({ ...VIEW, state: "executed", outcome: "Paid" });
    expect(screen.getByText("Version 1 already ran")).toBeInTheDocument();
    expect(screen.getByText("You’re looking at version 2, which didn’t run.")).toBeInTheDocument();
  });
  it("takes updates to the same version without asking", () => {
    const { show } = setup({ ...VIEW, signed: 0 });
    show(VIEW);
    expect(screen.queryByRole("button", { name: /Show version/ })).toBeNull();
    expect(screen.getByRole("region")).toHaveTextContent("1 of 2 signed");
  });
});

describe("SignOffPanel: the rest", () => {
  it("send back needs a question; Escape goes back without losing focus", async () => {
    const { u, onSendBack } = setup();
    await u.click(btn("Send back"));
    const field = screen.getByRole("textbox", { name: "What do you need to know, or what should change?" });
    expect(field).toHaveFocus();
    await u.click(btn("Send back"));
    expect(onSendBack).not.toHaveBeenCalled();
    expect(field).toHaveFocus();
    expect(field).toHaveAttribute("aria-invalid", "true");
    expect(field).toHaveAccessibleDescription("Write what’s wrong, or what should change.");
    expect(screen.getAllByRole("status").map((s) => s.textContent)).toContain("Write what’s wrong, or what should change.");
    await u.type(field, "W");
    expect(field).not.toHaveAttribute("aria-invalid");
    expect(field).toHaveAccessibleDescription("It comes back as a new version. Not a rejection.");
    await u.clear(field);
    await u.keyboard("{Escape}");
    expect(btn("Approve payment")).toHaveFocus();
    await u.click(btn("Send back"));
    expect(screen.getByRole("textbox")).not.toHaveAttribute("aria-invalid"); // a fresh form starts clean
    await u.type(screen.getByRole("textbox"), " Who confirmed it? {Enter}");
    expect(onSendBack).toHaveBeenCalledWith(1, "Who confirmed it?");
  });
  it("rejects with an optional reason, and withdraws", async () => {
    const { u, onReject, onWithdraw, show } = setup();
    await u.click(btn("Reject")); await u.click(btn("Reject"));
    expect(onReject).toHaveBeenCalledWith(1, ""); // a reason is optional, so no message
    expect(document.body.textContent).not.toContain("Write what’s wrong");
    show({ ...VIEW, mine: true, signatures: [{ name: "Dana Okafor", at: "2026-12-10T14:50:00Z" }] });
    await u.click(btn("Withdraw my signature"));
    expect(onWithdraw).toHaveBeenCalledWith(1);
  });
  it("offline: readable, not approvable, and it says why", async () => {
    const { u, onSign } = setup(VIEW, { unavailable: "You’re offline. Approving is off until you’re back." });
    await u.click(btn(/^Ending 4410/)); await u.click(btn("Approve payment"));
    expect(onSign).not.toHaveBeenCalled();
    expect(btn("Approve payment")).toHaveAccessibleDescription("You’re offline. Approving is off until you’re back.");
  });
  it("shows a refusal as an alert, and why the person who asked can't sign", () => {
    setup({ ...VIEW, blocked: "You asked for this, so someone else has to sign it." }, { refusal: "Something changed after it was signed, so it didn't run." });
    expect(screen.getByRole("alert")).toHaveTextContent("Something changed");
    expect(screen.queryByRole("button", { name: "Approve payment" })).toBeNull();
    expect(screen.getByText("You asked for this, so someone else has to sign it.")).toBeInTheDocument();
  });
  it("two signatures get two different strokes; a voided one is a line of text with none", () => {
    const { container } = setup({ ...VIEW, state: "executed", revision: 3, signed: 2, mine: true, outcome: "Paid", voided: V2.voided, signatures: [{ name: "Dana Okafor", at: "2026-12-10T14:56:00Z", confirmation: "Called the number on file" }, { name: "Sam Reyes", at: "2026-12-10T14:59:00Z" }] });
    const d = Array.from(container.querySelectorAll("[data-countersign-stroke] path"), (p) => p.getAttribute("d"));
    expect(d).toHaveLength(2); expect(d[0]).not.toBe(d[1]);
    expect(screen.getByRole("list", { name: "Signatures" })).toHaveTextContent("Dana Okafor signedcalled the number on file · 14:56");
    expect(screen.getByRole("list", { name: "Signatures" })).toHaveTextContent("Sam Reyes signed version 1 · no longer counts");
  });
  it("history: states have a glyph, events a dot", () => {
    const { container } = render(<SignOffHistory items={[{ id: "a", state: "sent-back", text: "Sent back by Dana Okafor", meta: "version 2", at: "2026-12-10T14:50:00Z" }, { id: "b", text: "Sam Reyes signed version 1", meta: "no longer counts", at: "2026-12-10T14:44:00Z" }]} />);
    expect(container.querySelectorAll("[data-state-glyph]")).toHaveLength(1);
    expect(container.querySelectorAll("[data-event-dot]")).toHaveLength(1);
  });
});
