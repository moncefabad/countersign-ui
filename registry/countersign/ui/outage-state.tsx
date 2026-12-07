import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";
import { Glyph } from "@/registry/countersign/ui/glyph";

/*
 * Outage state. Figma: Trust › Outage state (35:643). Figma property: scope panel.
 * A whole view has no decisions because a system failed. It uses the Unavailable diamond, slate colour and
 * a dashed outline: never the rejection glyph, colour or word, and outages are never counted as rejections.
 * One decision's outage uses Explanation card (outcome unavailable); an approved action that failed uses
 * Tool-call card (status not-executed).
 */

export type OutageStateProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children" | "title"> & {
  /** "Risk check hasn't responded since 13:58:40. 9 proposals are waiting for a risk review; none were rejected and nothing ran." */
  body: React.ReactNode;
  /** Retry and a link to the raw call or service status. */
  actions?: React.ReactNode;
  /** Figma `scope`. v0.1 has the full-panel case only. */
  scope?: "panel";
  /** Heading level for the label, to fit the page outline. */
  titleAs?: "h2" | "h3" | "h4";
};

export function OutageState({ body, actions, scope = "panel", titleAs: H = "h3", className, ...props }: OutageStateProps) {
  return (
    <div
      role="alert"
      data-scope={scope}
      data-state="unavailable"
      className={cn("font-cs-sans flex flex-col items-center gap-cs-2 rounded-md border border-dashed border-status-unavailable-border p-cs-8", className)}
      {...props}
    >
      <div className="flex flex-col items-center gap-cs-3">
        <Glyph state="unavailable" size={20} />
        <H className="text-center text-heading-3 text-balance text-status-unavailable-fg">Unavailable · no decision</H>
      </div>
      <p className="max-w-[560px] text-center text-body-m text-pretty text-text-secondary">{body}</p>
      {actions ? <div className="flex flex-wrap justify-center gap-cs-2 pt-cs-1">{actions}</div> : null}
    </div>
  );
}
