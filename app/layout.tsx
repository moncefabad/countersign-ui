import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import { THEME_SCRIPT } from "@/docs/site/theme-script";
import { SkipLink } from "@/docs/site/settings";
import { SiteHeader } from "@/docs/site/header";
import { GITHUB_URL, SITE_URL } from "@/docs/site/content";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Countersign", template: "%s · Countersign" },
  description: "An open-source design system for interfaces where automation decides and people countersign.",
  // Every page gets the shared preview image (app/opengraph-image.png) and points search engines at the main domain.
  alternates: { canonical: "./" },
  openGraph: { type: "website", siteName: "Countersign", url: "./" },
  twitter: { card: "summary_large_image" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={cn(GeistSans.variable, GeistMono.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-dvh overflow-x-clip">
        <SkipLink />
        <SiteHeader />
        <main id="main" tabIndex={-1} className="outline-none">
          {children}
        </main>
        <footer className="mx-auto max-w-[1280px] px-cs-4 py-cs-10 print:hidden text-caption text-pretty text-text-tertiary md:px-cs-8">
          <a href={GITHUB_URL} className={cn("rounded-sm underline", focusRing)}>GitHub</a>. MIT licensed. Fictional data only. Built with Next.js, Tailwind CSS, Radix primitives, Lucide icons and Geist; see THIRD PARTY NOTICES.
        </footer>
      </body>
    </html>
  );
}
