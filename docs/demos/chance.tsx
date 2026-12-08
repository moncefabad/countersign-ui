"use client";

import * as React from "react";
import { cn, focusRing, stateTransition } from "@/registry/countersign/lib/utils";
import { chanceToNotice } from "@/registry/countersign/lib/review-group";

const pct = (n: number) => `${Math.round(n * 100)}%`;

/** The chance that a random sample shows at least one wrong refund. The bars are the control. */
export function Chance({ items, wrong: known, opened: start }: { items: number; wrong: number; opened: number }) {
  const [wrong, setWrong] = React.useState(known), [opened, setOpened] = React.useState(start);
  const chance = (n: number) => chanceToNotice({ items, wrong, opened: n });
  return (
    <section aria-labelledby="chance" data-chance="" className="flex flex-col gap-cs-5 rounded-md bg-surface-raised p-cs-6 inset-ring inset-ring-border-card max-md:p-cs-4">
      <div className="flex flex-wrap items-center justify-between gap-cs-3">
        <h2 id="chance" tabIndex={-1} className="text-heading-3 text-text-primary outline-none">How many should you open?</h2>
        <div role="group" aria-label={`Wrong refunds, out of ${items}`} className="flex rounded-pill bg-surface-inset p-cs-0-5">
          {[1, known].map((n) => <button key={n} type="button" aria-pressed={wrong === n} onClick={() => setWrong(n)} className={cn("min-h-8 rounded-pill px-cs-3 text-label-m max-md:min-h-10", wrong === n ? "bg-surface-track-selected text-text-primary inset-ring inset-ring-border-card" : "text-text-secondary hover:text-text-primary", stateTransition, focusRing)}>{n} wrong</button>)}
        </div>
      </div>
      <div role="status" className="flex flex-col gap-cs-1">
        <p className="text-[72px] leading-none font-medium tracking-[-0.04em] text-text-primary">{pct(chance(opened))}</p>
        <p className="text-body-m text-balance text-text-secondary">chance to notice if you open <span className="text-text-primary">{opened}</span> of {items} and <span className="text-text-primary">{wrong === 1 ? "1 is" : `${wrong} are`}</span> wrong</p>
      </div>
      <div role="group" aria-label="How many to open" className="grid grid-cols-5 gap-cs-2">
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n === opened;
          return (
            <button key={n} type="button" aria-pressed={on} aria-label={`Open ${n}: ${pct(chance(n))}`} onClick={() => setOpened(n)} className={cn("group/bar flex flex-col items-center gap-cs-2 rounded-sm pb-cs-1", focusRing)}>
              <span aria-hidden="true" className="relative h-32 w-11 overflow-hidden rounded-sm bg-surface-inset">
                <span className={cn("absolute inset-x-0 bottom-0 h-full origin-bottom transition-[scale,background-color] duration-(--cs-motion-duration-slow) ease-standard reduce-motion:transition-none", on ? "bg-text-primary" : "bg-border-strong group-hover/bar:bg-text-tertiary")} style={{ scale: `1 ${chance(n)}` }} />
              </span>
              <span aria-hidden="true" className={cn("font-cs-mono text-data-m", on ? "text-text-primary" : "text-text-secondary")}>{n}</span>
            </button>
          );
        })}
      </div>
      <p className="text-body-s text-pretty text-text-secondary">A few random ones are good at showing that a rule is broken. They’re bad at finding one bad refund.</p>
    </section>
  );
}
