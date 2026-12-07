"use client";
import * as React from "react";
import Link from "next/link";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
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
    <header className={cn("sticky top-0 z-30 border-b", scrolled ? "border-border-subtle bg-surface-base" : "border-transparent")}>
      <div className="mx-auto flex h-14 max-w-[1280px] items-center gap-cs-8 px-cs-4 max-md:justify-between max-md:gap-cs-3 md:px-cs-8">
        <Link href="/" className={cn("flex min-h-6 items-center gap-cs-2 rounded-sm text-heading-4 text-text-primary max-md:text-label-m", focusRing)}>
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20">
            <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
            <path d="M5.5 12.5c1.6-2.8 3-3.4 3.4-2.2.4 1.1-.9 2.6.3 2.4 1.4-.2 3-3.8 5.3-5.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
          Countersign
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
