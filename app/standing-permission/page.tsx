import type { Metadata } from "next";
import Link from "next/link";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";
import { Code } from "@/docs/site/code";
import { CopyCommand } from "@/docs/site/copy-command";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

export const metadata: Metadata = { title: "Standing permission", description: "Let an agent do one kind of action without asking each time, within limits and until a date, signed by its owner. And why that's a risk." };

const a = cn("rounded-sm text-accent-text underline", focusRing);

export default function StandingPermission() {
  return (
    <DocShell current="/standing-permission">
      <PageHeader overline="Guides" title="Standing permission" lede="Let an agent do one kind of action without asking each time, within limits, until a date. Its owner signs it once.">
        <p className="text-body-m text-text-secondary"><Link href="/demos/permission" className={a}>Try it: Should the agent stop asking?</Link></p>
      </PageHeader>

      <section aria-labelledby="when" className="flex flex-col gap-cs-4">
        <SectionHeading id="when" title="When to use it" sub="And when not to." />
        <Prose>
          <p><strong>The risk is a rubber stamp signed once.</strong> A permission approves requests nobody looks at. So it covers one action that passed one rule, with limits on the largest amount, the total and the number of uses, and it ends on its own, 30 days after it’s signed at most. There’s no “always allow”.</p>
          <p><strong>Use it</strong> when people keep approving the same small, undoable thing for the same reason, and you’ve seen that the rule behind it holds. The refunds demo ends with “learn which rules to write”: this is where the rule gets written.</p>
          <p><strong>Don’t use it</strong> to make a queue shorter when the rule is shaky. It never covers permanent (high-risk) actions, two-person actions, requests with a key fact to confirm, or requests whose check failed or is missing. Those go to people, with the reason.</p>
          <p><strong>Before signing, look at the past.</strong> <code>previewPermission()</code> replays the draft on the requests you pass in, with its limits, and lists the ones that were later sent back first. It’s a look at the past, not a promise.</p>
        </Prose>
        <CopyCommand command="npx shadcn@latest add @countersign/permission-panel" />
      </section>

      <section aria-labelledby="server" className="flex flex-col gap-cs-4">
        <SectionHeading id="server" title="On your server" sub="The limits are checked as each request runs." />
        <Code>{`import { applyPermission, draftPermission, permissionsIn, previewPermission, signPermission, updatePermission } from "@/lib/review-permission";
import { runOnce } from "@/lib/review";

const terms = {
  title: "Late refunds under $50",
  action: "refunds.issue", // one action
  rule: "parcel not delivered", // requests need check: { rule, passed: true }
  limits: { currency: "USD", perUse: 5000, total: 50000, uses: 50 }, // smallest unit: 5000 is $50.00
  endsAt: inSevenDays, // 30 days after signing at most; a short default is safer
  owner: sam, // a signed-in person with an id
  noun: { one: "refund", many: "refunds" },
};

// 1. Before signing: what it would have done.
const preview = previewPermission(terms, lastMonthsRefunds, { now: now() });
// "Last 30 days, this would have approved 23 refunds, $611.00. 2 of them were later sent back."

// 2. The owner signs the version they were shown. Anyone else is refused.
await permissions.save(await draftPermission({ id: "late-refunds", terms, by: sam.name, at: now() }), 0);
await updatePermission(permissions, "late-refunds", (p) => signPermission(p, { by: sam, version: 1, fingerprint: p.versions[0].fingerprint, at: now() }));

// 3. When a request arrives: approved by the permission (no stroke), or back to people with the reason.
const applied = await applyPermission({ reviews, permissions }, requestId, "late-refunds", now());

// 4. Run it. authorize() asks the permission again and takes one use, in one save.
const done = await runOnce(reviews, requestId, { load, claim, run, permissions: permissionsIn(permissions) });
// Over a limit, ended, paused or revoked: done.ok is false, and the request is back with people, saying why.`}</Code>
        <Prose>
          <p><strong>Two requests can’t both fit under the last $20.</strong> The limits are checked in <code>authorize()</code> at the moment of running, and the use is taken in the same save as the check. A request that doesn’t fit goes to people with “The permission has $5.00 left of $50.00, and this is $15.00.” It never fails quietly and never waits for the permission to come back.</p>
          <p><strong>Without <code>permissions</code>, nothing a permission approved runs.</strong> A permit written into your store by hand doesn’t either: the permission store has to agree, for that version and fingerprint.</p>
          <p><strong>Once a request is with people, it stays with them</strong> for that version, even if you raise the limits later. Nobody’s review is approved from under them.</p>
          <p>The permission store works like the review store: <code>save(permission, expected)</code> writes only if the stored permission still has that many versions and events in total.</p>
        </Prose>
      </section>

      <section aria-labelledby="changes" className="flex flex-col gap-cs-4">
        <SectionHeading id="changes" title="Changing, pausing, ending" sub="Effective for the next request." />
        <Code>{`await updatePermission(permissions, id, (p) => pausePermission(p, { by: anyone, at: now() })); // anyone signed in
await updatePermission(permissions, id, (p) => resumePermission(p, { by: sam, at: now() })); // the owner only
await updatePermission(permissions, id, (p) => revokePermission(p, { by: sam, at: now(), reason })); // for good
await updatePermission(permissions, id, (p) => changePermission(p, { terms: newTerms, by: sam.name, at: now() })); // a new version, signed again`}</Code>
        <Prose>
          <p><strong>A change is a new version that the owner signs again.</strong> The version in force stays in force until then. A request it approved under the old version and runs after the new one is signed goes back to people.</p>
          <p><strong>Uses keep the version that approved them, and every use counts toward the current limits.</strong> Signing a new version doesn’t reset the total.</p>
          <p><strong>A pause or a revoke takes effect for the next request.</strong> One that had already started finishes. Pass <code>finishedAt</code> to <code>permissionView()</code> and its record says “Started before it was paused at 16:40, and finished after”.</p>
          <p><strong>A use counts from the moment it starts,</strong> even if the action then fails, because the other side may have acted, and even if it’s later undone: an undo doesn’t give the use back. The panel says so.</p>
          <p><strong>If your server stops after a use is taken,</strong> a retried <code>runOnce()</code> doesn’t count it twice, but checks everything else again: paused, revoked, ended, a newly signed version, and that the request is still the version the use was for.</p>
        </Prose>
      </section>

      <section aria-labelledby="tell" className="flex flex-col gap-cs-4">
        <SectionHeading id="tell" title="Telling the owner" sub="Countersign sends nothing itself." />
        <Code>{`permissionsIn(permissions, {
  onUse: async (use) => {
    // use.permission (id, title, owner), use.title, use.amount, use.used { count, amount }, use.limits
    await yourApp.notify(use.permission.owner.id, \`\${use.title}: used \${use.used.count} of \${use.limits.uses}\`);
    // or keep them and send one summary a day
  },
});`}</Code>
        <Prose><p><code>onUse</code> is called after each new use is saved. An error in it is caught and doesn’t stop the request. A permission signed on a Friday evening runs all weekend: decide how its owner hears about it.</p></Prose>
      </section>

      <section aria-labelledby="panel" className="flex flex-col gap-cs-4">
        <SectionHeading id="panel" title="In the browser" sub="The draft, then the permission in use." />
        <Code>{`<PermissionDraft terms={draft} onChange={setDraft} preview={preview} who="the support agent" now={now} onSign={sign} />

<PermissionPanel view={permissionView(permission, user, now)} onPause={pause} onResume={resume} onRevoke={revoke} onChange={change} />
// "Used 12 of 50 · $380.00 of $500.00 · ends 8 January"

<SignOffPanel view={viewFor(review, user, now)} onReject={reject} />
// "Approved by the permission Late refunds under $50, owned by Sam Reyes", with no stroke, and Reject until it runs`}</Code>
        <Prose>
          <p>The owner’s signature on the permission has the stroke. The requests it approves don’t: no person signed them. A request the permission couldn’t approve shows why on top, and is reviewed like any other.</p>
        </Prose>
      </section>

      <section aria-labelledby="limits" className="flex flex-col gap-cs-4">
        <SectionHeading id="limits" title="What it can’t do" sub="Read this before you rely on it." />
        <Prose>
          <p><strong>It can’t know that your rule is right.</strong> A permission is only as good as the check it relies on. If the tracking feed goes down again, it approves the same bad refunds until somebody pauses it. The preview shows how it would have done; it can’t show what changes next.</p>
          <p><strong>It doesn’t tell anyone.</strong> Countersign has no notifications. If you sign one on a Friday evening, nobody watches it over the weekend unless your app does: use <code>onUse</code>, and keep end dates short.</p>
          <p><strong>It can’t limit what it can’t add up.</strong> Requests need an amount in the permission’s currency; anything else goes to people.</p>
          <p>The fingerprint of a permission detects changes to its terms. It doesn’t prove who signed: that rests on your sign-in.</p>
        </Prose>
      </section>
    </DocShell>
  );
}
