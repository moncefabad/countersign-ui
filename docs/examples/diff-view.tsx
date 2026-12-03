import { DiffView } from "@/registry/countersign/ui/diff-view";
import { Example } from "@/docs/site/doc-page";

export default function DiffViewExamples() {
  return (
    <Example title="Edited before running" description="Every change has a symbol and a word (~ Changed, + Added, − Removed, · Unchanged), never red and green. The count always equals the rows; unchanged fields that matter for context stay." className="block">
      <DiffView className="max-w-[640px]" editedBy="Sam Reyes" editedAt="14:05:02" fields={[
        { field: "amount", before: "240.00", after: "180.00" },
        { field: "coupon", before: "\"SPRING10\"" },
        { field: "note", after: "\"Partial refund: one item kept\"" },
        { field: "currency", before: "\"USD\"", after: "\"USD\"" },
      ]} />
    </Example>
  );
}
