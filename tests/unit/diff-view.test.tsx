import { render, screen, within } from "@testing-library/react";
import { DiffView, diffChange } from "@/registry/countersign/ui/diff-view";

const FIELDS = [
  { field: "amount", before: "240.00", after: "180.00" },
  { field: "coupon", before: "\"SPRING10\"" },
  { field: "note", after: "\"Partial refund: one item kept\"" },
  { field: "currency", before: "\"USD\"", after: "\"USD\"" },
];

describe("DiffView", () => {
  it("derives the change and keeps the count equal to the rows", () => {
    expect(FIELDS.map(diffChange)).toEqual(["changed", "removed", "added", "unchanged"]);
    render(<DiffView fields={FIELDS} editedBy="Sam Reyes" editedAt="14:05:02" />);
    expect(screen.getByRole("table")).toHaveAccessibleDescription("3 of 4 fields changed");
    expect(screen.getAllByRole("row")).toHaveLength(5);
  });
  it("every change has a word, not just a colour", () => {
    render(<DiffView fields={FIELDS} editedBy="Sam Reyes" editedAt="14:05:02" />);
    const amount = screen.getByRole("row", { name: /amount/ });
    expect(within(amount).getByText("Changed")).toBeInTheDocument();
    expect(within(screen.getByRole("row", { name: /coupon/ })).getByText("removed")).toBeInTheDocument();
    expect(within(screen.getByRole("row", { name: /note/ })).getByText("not set")).toBeInTheDocument();
    expect(screen.getByRole("table").innerHTML).not.toMatch(/status-(positive|negative)/);
  });
});
