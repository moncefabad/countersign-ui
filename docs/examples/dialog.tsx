"use client";
import { Button } from "@/registry/countersign/ui/button";
import { Dialog, DialogAction, DialogCancel, DialogClose } from "@/registry/countersign/ui/dialog";
import { Example } from "@/docs/site/doc-page";

export default function DialogExamples() {
  return (
    <>
      <Example title="Default" description="Title as a question with the number; the body says the consequence. Focus starts on the least destructive action; Esc closes and focus returns to the trigger.">
        <Dialog
          trigger={<Button variant="secondary" label="Approve refund…" />}
          title="Approve refund of $240.00?"
          body="Approve runs refunds.issue once for order 4821. A sent refund can't be recalled from here."
          actions={<>
            <DialogClose asChild><Button variant="secondary" label="Cancel" data-autofocus /></DialogClose>
            <DialogClose asChild><Button variant="primary" label="Approve refund" /></DialogClose>
          </>}
        />
      </Example>
      <Example title="Destructive" description="role=alertdialog. The confirm is the neutral destructive button with the verb and object; colour is never borrowed from a status.">
        <Dialog
          kind="destructive"
          trigger={<Button variant="destructive" label="Delete strategy" />}
          title="Delete strategy “Crossover 5/30”?"
          body="The strategy and its 14 simulated runs are deleted. The audit records of past decisions are kept."
          actions={<>
            <DialogCancel asChild><Button variant="secondary" label="Cancel" data-autofocus /></DialogCancel>
            <DialogAction asChild><Button variant="destructive" label="Delete strategy" /></DialogAction>
          </>}
        />
      </Example>
    </>
  );
}
