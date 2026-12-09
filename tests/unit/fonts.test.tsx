import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, screen } from "@testing-library/react";
import { Badge } from "@/registry/countersign/ui/badge";
import { Button } from "@/registry/countersign/ui/button";
import { Card } from "@/registry/countersign/ui/card";
import { DecisionBadge } from "@/registry/countersign/ui/decision-badge";
import { Input } from "@/registry/countersign/ui/input";
import { RunStatusBanner } from "@/registry/countersign/ui/run-status-banner";
import { ReviewPanel } from "@/registry/countersign/ui/review-panel";

// Components set their own fonts from --cs-font-sans / --cs-font-mono (utilities font-cs-sans, font-cs-mono),
// so a host app's @theme can't swap them, and a broken host font (one that falls back to serif) never reaches them.
const UI = path.join(process.cwd(), "registry/countersign/ui");

describe("Countersign components own their fonts", () => {
  it("no component uses the host's font-sans or font-mono utilities", () => {
    const offenders = readdirSync(UI)
      .filter((f) => f.endsWith(".tsx"))
      .flatMap((f) => (readFileSync(path.join(UI, f), "utf8").match(/(?<![\w-])font-(sans|mono)(?![\w-])/g) ?? []).map((m) => `${f}: ${m}`));
    expect(offenders).toEqual([]);
  });

  it("component roots set the Countersign sans font", () => {
    const { container } = render(
      <>
        <Button label="Approve" />
        <Badge label="12 tool calls" />
        <Card title="Card">Body</Card>
        <DecisionBadge state="approved" />
        <Input label="Quantity" />
        <RunStatusBanner state="completed" summary="500 steps" />
        <ReviewPanel state="needs-review" actor="Ops copilot" time="14:05:10" title="Send refund" explanation="Needs review." />
      </>,
    );
    const roots = Array.from(container.children);
    expect(roots).toHaveLength(7);
    for (const el of roots) expect(el.className, el.outerHTML.slice(0, 80)).toContain("font-cs-sans");
    expect(screen.getByText("12 tool calls").className).toContain("font-cs-sans");
  });

  it("in metadata, numbers have tabular figures and ids are Mono; a consumer class can still override the family", () => {
    render(<><Badge size="sm" label="Seed 1234" /><Badge size="sm" label="Run run_7f2e, ended." /><Button label="Mono button" className="font-cs-mono" /></>);
    expect(screen.getByText("1234").className).toBe("tabular-nums");
    expect(screen.getByText("run_7f2e").className).toBe("font-cs-mono"); // the comma stays outside, in Sans
    expect(screen.getByText("run_7f2e").nextSibling?.textContent).toBe(",");
    expect(screen.getByText("1234").closest("[data-size=sm]")!.className).toContain("font-cs-sans");
    expect(screen.getByRole("button", { name: "Mono button" }).className).not.toContain("font-cs-sans");
  });
});

// In a project with a Base UI style (the shadcn default since 2026) the CLI rewrites a literal asChild to a render prop,
// and Radix components stop compiling. `{...slot}` survives.
it("no component writes asChild as a JSX prop", () => {
  const offenders = readdirSync(UI).filter((f) => f.endsWith(".tsx")).filter((f) => readFileSync(path.join(UI, f), "utf8").split("\n").some((l) => !/^\s*(\/\*\*|\*|\/\/)/.test(l) && /<[\w.]+[^>]*\sasChild[\s>/=]/.test(l)));
  expect(offenders).toEqual([]);
});
