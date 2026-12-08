"use client";

import * as React from "react";
import { Button } from "@/registry/countersign/ui/button";

/** "Try to cheat": each button runs the real core on its own copy and shows the refusal. */
export function Cheats({ cheats, what }: { cheats: { id: string; label: string; attempt: () => Promise<{ ok: boolean; reason?: string }> }[]; what: string }) {
  const [results, setResults] = React.useState<Record<string, string>>({});
  return (
    <section aria-labelledby="cheat" className="flex max-w-[680px] flex-col gap-cs-3">
      <div className="flex flex-col gap-cs-1">
        <h2 id="cheat" className="text-heading-3 text-text-primary">Try to cheat</h2>
        <p className="text-body-s text-text-secondary">Each button tries it for real, on a fresh copy of the {what}.</p>
      </div>
      <ul className="flex flex-col gap-cs-2">
        {cheats.map((c) => (
          <li key={c.id} className="flex min-h-14 flex-wrap items-center gap-x-cs-4 gap-y-cs-2 rounded-md bg-surface-raised px-cs-4 py-cs-2 inset-ring inset-ring-border-card">
            <Button variant="secondary" label={c.label} className="w-[180px] max-md:w-full" onClick={async () => { const r = await c.attempt(); setResults((x) => ({ ...x, [c.id]: r.ok ? "It worked. That’s a bug: please report it." : `Refused. ${r.reason}` })); }} />
            <p role="status" className="min-w-0 flex-1 basis-[220px] text-body-s text-pretty text-text-primary">{results[c.id]}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
