"use client";
import * as React from "react";
import Link from "next/link";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { Logo } from "@/docs/site/logo";
import { SiteSettings } from "@/docs/site/settings";
import { GITHUB_URL } from "@/docs/site/content";

const LINKS = [["/getting-started", "Docs"], ["/components/review-panel", "Components"], ["/demos/copilot", "Demos"]];

/** Clear at the top of the page; a solid fill and a faint edge once content scrolls under it. */
export function SiteHeader() {
  const [scrolled, setScrolled] = React.useState(false);
  React.useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return (
    <header className={cn("sticky top-0 z-30 border-b print:hidden", scrolled ? "border-border-subtle bg-surface-base" : "border-transparent")}>
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-cs-8 px-cs-4 max-md:justify-between max-md:gap-cs-3 md:px-cs-8">
        <Link href="/" aria-label="Countersign" className={cn("flex min-h-6 shrink-0 items-center rounded-sm text-text-primary", focusRing)}>
          <Logo className="h-5 w-auto max-md:hidden" />
          <Logo symbolOnly className="h-[19px] w-auto md:hidden" />
        </Link>
        <nav aria-label="Site" className="flex items-center gap-cs-6 text-body-s max-md:gap-cs-3">
          {LINKS.map(([href, label]) => <Link key={href} href={href} className={cn("inline-flex min-h-6 items-center rounded-sm text-text-secondary hover:text-text-primary", focusRing)}>{label}</Link>)}
        </nav>
        <div className="flex items-center gap-cs-2 md:ml-auto">
          <SiteSettings />
          <a href={GITHUB_URL} className={cn("inline-flex h-control-height-md items-center rounded-pill bg-action-secondary px-cs-4 text-label-m text-text-primary hover:bg-action-secondary-hover max-md:hidden", focusRing)}>GitHub</a>
        </div>
      </div>
    </header>
  );
}
