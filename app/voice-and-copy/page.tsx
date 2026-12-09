import type { Metadata } from "next";
import { DocShell, PageHeader, Prose, SectionHeading } from "@/docs/site/shell";

export const metadata: Metadata = { title: "Voice and copy", description: "How Countersign writes: plain, specific, calm." };

const RULES: [string, string][] = [
  ["Say what happened, then why, then what to do next.", "Rejected by Risk check · max trade size. $10,469 against a $10,000 limit. Lower the quantity or raise the cap."],
  ["Numbers over adjectives.", "Not “large”, “risky” or “slow”, but “$12,400”, “4.7% over” or “10.2 s”."],
  ["Name the actor.", "“Risk check”, “Refund policy”, “Ops copilot”, “you”, “Sam Reyes”. Never a passive “was rejected”."],
  ["Rule · limit · actual · margin, in that order.", "{actual} against a {limit} limit, over by {margin}."],
  ["Never call a failure a decision.", "Outages say “no decision” and “didn’t respond”, never “rejected”, “denied” or “blocked”. Where it could be confused, add: “This isn’t a rejection.”"],
  ["Never blame the person.", "“The quantity is over the cap”, not “You entered too many shares”."],
  ["Calm, not cheerful.", "No exclamation marks, no “Oops”, no “Success!”. A completed run says “Completed”."],
  ["Use the state labels exactly as written.", "“Needs review”, “Held · no action”, “Unavailable · no decision”."],
  ["Label what isn’t plain fact.", "Simulated, Estimated, Stale · 14 min, Not logged. Never “N/A”, “—” or 0 for a missing value."],
  ["Format numbers so they line up.", "Tabular figures in sentences, Geist Mono for IDs, code and table columns, signs on every change (+$469, −$1,210 with a true minus), units always (840 ms, 10.2 s), absolute times in logs (14:05:12)."],
];
const BEFORE_AFTER: [string, string][] = [
  ["Trade rejected.", "Rejected by Risk check · max trade size. $10,469 against a $10,000 limit, over by $469 (4.7%)."],
  ["Simulation completed successfully! (after 9 risk-check timeouts)", "Completed with errors · 9 steps had no risk review because Risk check was unavailable. Run again with the same seed."],
  ["Oops! Something went wrong. Please try again.", "Unavailable · no decision. The copilot’s reply couldn’t be read, so nothing was sent. This isn’t a rejection. [Retry]"],
  ["This action requires approval.", "Needs review · refund policy. $180.00 against a $100.00 auto-approve limit. Expires in 30 min. [Approve] [Edit before running] [Reject]"],
];
const TEMPLATES: [string, string][] = [
  ["Rejection", "Rejected by {actor} · {rule}. {actual} against a {limit} limit, over by {margin}. {next step}"],
  ["Approval", "Approved by {actor}. {k} of {n} rules passed."],
  ["Held", "No action. {reason}."],
  ["Needs review", "Needs review · {policy}. {actual} against a {limit} limit. Expires in {duration}."],
  ["Edited", "Edited by {person} before running: {field} {before} → {after}."],
  ["Not executed", "Approved, but it didn’t run: {reason}. {next step}"],
  ["Unavailable", "No decision. {system} didn’t respond, so nothing ran. This isn’t a rejection."],
  ["Run, faults", "Completed with errors · {k} {steps} had no {review type} because {system} was unavailable."],
  ["Pre-flight", "{Consequence}. With {setting A} and {setting B}, {mechanism}. [Fix 1] [Fix 2] [Run anyway]"],
];

export default function VoiceAndCopy() {
  return (
    <DocShell current="/voice-and-copy">
      <PageHeader overline="Start" title="Voice and copy" lede="Countersign sounds like a careful colleague reading out the log: plain, specific, calm. It says what happened, why, and what to do next, in that order, and stops." />
      <section aria-labelledby="rules" className="flex flex-col gap-cs-4">
        <SectionHeading id="rules" title="Ten rules" sub="The same voice on every screen." />
        <ol className="flex max-w-[760px] list-none flex-col gap-cs-3 p-0">
          {RULES.map(([r, e], i) => (
            <li key={r} className="grid grid-cols-[32px_minmax(0,1fr)] gap-cs-2">
              <span className="text-data-s font-mono text-text-tertiary">{String(i + 1).padStart(2, "0")}</span>
              <div><p className="text-label-m text-text-primary">{r}</p><p className="text-body-s text-text-secondary">{e}</p></div>
            </li>
          ))}
        </ol>
        <Prose><p><strong>Buttons are verbs that say what happens:</strong> “Approve”, “Edit before running”, “Reject”, “Retry”, “Run anyway”, “Set quantity to 66”. Never “OK”, “Submit” or “Continue”.</p></Prose>
      </section>
      <section aria-labelledby="ba" className="flex flex-col gap-cs-4">
        <SectionHeading id="ba" title="Before and after" sub="The usual wording, then ours." />
        <div className="grid gap-cs-3">
          {BEFORE_AFTER.map(([b, a]) => (
            <div key={b} className="grid gap-cs-2 rounded-md bg-surface-raised p-panel-pad inset-ring inset-ring-border-card md:grid-cols-2">
              <p className="text-body-s text-text-tertiary"><span className="text-overline uppercase">Before · </span>{b}</p>
              <p className="text-body-s text-text-primary"><span className="text-overline text-text-tertiary uppercase">After · </span>{a}</p>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="templates" className="flex flex-col gap-cs-4">
        <SectionHeading id="templates" title="Templates" sub="Fill in the facts." />
        <dl className="grid max-w-[900px] grid-cols-[140px_minmax(0,1fr)] gap-x-cs-4 gap-y-cs-2">
          {TEMPLATES.map(([k, v]) => <div key={k} className="contents"><dt className="text-label-s text-text-secondary">{k}</dt><dd className="text-data-s font-mono text-text-primary">{v}</dd></div>)}
        </dl>
      </section>
    </DocShell>
  );
}
