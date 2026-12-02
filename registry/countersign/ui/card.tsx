import * as React from "react";
import { cn } from "@/registry/countersign/lib/utils";

/*
 * Card. Figma: Core › Card (27:213). Figma props: surface base | raised | inset, title, showTitle.
 * Compact density inside whatever the page spacing. Don't nest raised in raised: step to inset.
 */
export type CardProps = Omit<React.HTMLAttributes<HTMLElement>, "title"> & {
  surface?: "base" | "raised" | "inset";
  /** Names the content ("Explanation", "Raw response"). Figma showTitle is implied by passing it. */
  title?: React.ReactNode;
  titleAs?: "h2" | "h3" | "h4";
  /** Render as a labelled region (landmark) when the card is a major panel. */
  region?: boolean;
};

export function Card({ surface = "raised", title, titleAs: H = "h3", region = false, className, children, ...props }: CardProps) {
  const titleId = React.useId();
  const Tag = region ? "section" : "div";
  return (
    <Tag
      data-surface={surface}
      aria-labelledby={region && title ? titleId : undefined}
      className={cn(
        "flex flex-col gap-stack-gap rounded-md p-panel-pad shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]",
        surface === "raised" && "bg-surface-raised shadow-[inset_0_0_0_1px_var(--cs-border-subtle),var(--cs-elevation-raised)]",
        surface === "base" && "bg-surface-base",
        surface === "inset" && "bg-surface-inset",
        className,
      )}
      {...props}
    >
      {title ? <H id={titleId} className="text-heading-4 text-text-primary">{title}</H> : null}
      {children}
    </Tag>
  );
}
