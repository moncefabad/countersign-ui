import type { Metadata } from "next";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { Code } from "@/docs/site/code";
import { CopyCommand } from "@/docs/site/copy-command";

export const metadata: Metadata = { title: "LangGraph", description: "Pause a LangGraph graph with interrupt() until people decide, and resume it with Command({ resume }). Where the side effects must go." };

export default function LangGraph() {
  return (
    <DocShell current="/langgraph">
      <PageHeader overline="Guides" title="LangGraph" lede="Pause a graph with interrupt() until people decide, and wake it with Command({ resume }). The same panels, store and authorize() as with the AI SDK." />

      <section aria-labelledby="nodes" className="flex flex-col gap-cs-4">
        <SectionHeading id="nodes" title="Three nodes" sub="Tested with @langchain/langgraph 1.7.5." />
        <CopyCommand command="npx shadcn@latest add @countersign/review-langgraph" />
        <Code>{`import { waitForPeople, pausedOn, resumeFor } from "@/lib/review-langgraph";
import { openReview, runOnce } from "@/lib/review";

graph
  // 1. Make the request. save(review, 0) does nothing the second time, so it's safe if this node runs again.
  .addNode("propose", async (s) => {
    await store.save(await openReview({ id: s.requestId, proposedBy, content: load(s), at: now() }), 0);
    await notifyReviewers(s.requestId); // side effects go here, in a node that never pauses
    return {};
  })
  // 2. Pause. Nothing above waitForPeople(): LangGraph runs this node again from the top when it resumes.
  .addNode("review", async (s) => ({ decision: await waitForPeople(store, s.requestId) }))
  // 3. Act through runOnce(): it checks your store again and claims the request, so it runs once.
  .addNode("act", async (s) => {
    if (s.decision.state !== "approved") return { result: s.decision.state };
    const done = await runOnce(store, s.requestId, { load: () => load(s), claim, run: (input) => refunds.issue(input) });
    return { result: done.ok ? "Refunded" : done.reason };
  })
  .compile({ checkpointer }); // a durable one in production

// Your server, after a person decided in a panel:
const wake = resumeFor(await store.load(requestId), now()); // null while people are still deciding
if (wake) await graph.invoke(wake, { configurable: { thread_id } });

// Which requests a run is waiting on:
pausedOn(await graph.invoke(input, config)); // ["refund-7712"]`}</Code>
        <Prose>
          <p><strong>Where the side effects go.</strong> When a graph resumes, LangGraph runs the paused node again from the top. Anything before <code>interrupt()</code> in that node runs twice: a notification, a payment, a new request id. The example has a careless node that notifies before waiting, and it notifies twice. Put side effects in a node that never pauses, make them safe to repeat (save with 0), or run them through <code>runOnce()</code> after the pause.</p>
          <p><strong>The resume value is a wake-up call, nothing more.</strong> Whoever calls <code>{"invoke(new Command({ resume }))"}</code> chooses it. <code>waitForPeople()</code> reads your store each time it wakes, and pauses again if nobody has decided. A forged “approved” resumes nothing.</p>
          <p>A standing permission that approved the request means no pause at all: <code>waitForPeople()</code> returns <code>by: &quot;permission&quot;</code>, and <code>runOnce()</code> with <code>permissions</code> takes one use as it runs.</p>
        </Prose>
      </section>

      <section aria-labelledby="states" className="flex flex-col gap-cs-4">
        <SectionHeading id="states" title="Every status" sub="What waitForPeople() returns." />
        <Prose>
          <ul>
            <li>Still open: it pauses (the graph’s result has <code>__interrupt__</code>, and <code>pausedOn()</code> names the request).</li>
            <li>Signed by enough people: <code>approved</code>, <code>by: &quot;person&quot;</code>. Approved by a standing permission: <code>approved</code>, <code>by: &quot;permission&quot;</code>, with no stroke anywhere.</li>
            <li>Rejected: <code>rejected</code> with the reason. Sent back: <code>sent-back</code> with the question; the agent’s answer becomes a new version.</li>
            <li>Nobody signed in time: <code>expired</code>. Nothing runs.</li>
            <li>An error while running: <code>runOnce()</code> records Approved, not executed, and throws it again in your act node.</li>
          </ul>
        </Prose>
      </section>

      <section aria-labelledby="limits" className="flex flex-col gap-cs-4">
        <SectionHeading id="limits" title="What it can’t do" sub="So this doesn’t pretend to." />
        <Prose>
          <p><strong>No edited input from the resume value.</strong> LangGraph lets you resume with changed arguments, but nobody signed them. Change the request with <code>revise()</code>, and people sign the new version.</p>
          <p><strong>No pause without a checkpointer.</strong> MemorySaver forgets everything on restart.</p>
          <p><strong>No try/catch around <code>interrupt()</code>.</strong> It pauses by throwing; catching it breaks the pause.</p>
          <p>The example runs the real graph with a scripted model, so it needs no API key: <code>npm run example:langgraph</code>.</p>
        </Prose>
      </section>
    </DocShell>
  );
}
