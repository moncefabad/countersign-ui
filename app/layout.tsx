import type { Metadata } from "next";
import Link from "next/link";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { THEME_SCRIPT } from "@/docs/site/theme-script";
import { SiteSettings, SkipLink } from "@/docs/site/settings";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

export const metadata: Metadata = {
  title: { default: "Countersign", template: "%s · Countersign" },
  description: "An open-source design system for interfaces where automation decides and people countersign.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(GeistSans.variable, GeistMono.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh overflow-x-clip">
        <SkipLink />
        <header className="sticky top-0 z-30 bg-surface-base/90 shadow-[inset_0_-1px_0_var(--cs-border-subtle)] backdrop-blur">
          <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-cs-3 px-cs-4 py-cs-3 md:px-cs-8">
            <Link href="/" className={cn("flex items-center gap-cs-2 rounded-sm text-heading-4", focusRing)}>
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" className="text-text-primary">
                <circle cx="10" cy="10" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
                <path d="M5.5 12.5c1.6-2.8 3-3.4 3.4-2.2.4 1.1-.9 2.6.3 2.4 1.4-.2 3-3.8 5.3-5.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              Countersign
              <span className="text-data-xs font-mono text-text-tertiary">v0.1</span>
            </Link>
            <nav aria-label="Site" className="flex flex-wrap items-center gap-cs-6 text-body-s max-md:gap-cs-4">
              {[["/getting-started", "Docs"], ["/components/review-panel", "Components"], ["/demos/copilot", "Demos"]].map(([href, label]) => (
                <Link key={href} href={href} className={cn("rounded-sm text-text-secondary hover:text-text-primary", focusRing)}>{label}</Link>
              ))}
            </nav>
            <SiteSettings />
          </div>
        </header>
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="mx-auto max-w-[1280px] px-cs-4 py-cs-10 text-caption text-text-tertiary md:px-cs-8">
          MIT licensed. Fictional data only. Built with Next.js, Tailwind CSS, Radix primitives, Lucide icons and Geist; see THIRD PARTY NOTICES.
        </footer>
      </body>
    </html>
  );
}
