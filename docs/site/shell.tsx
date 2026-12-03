import Link from "next/link";
import { cn, focusRing } from "@/registry/countersign/lib/utils";
import { NAV } from "@/docs/site/nav";

/** The docs page template: section nav on the left, the article on the right. Used by every docs page. */
export function DocShell({ current, children }: { current: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid max-w-[1280px] gap-cs-10 px-cs-4 py-cs-10 md:px-cs-8 lg:grid-cols-[220px_minmax(0,1fr)]">
      <nav aria-label="Documentation" className="lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7rem)] lg:self-start lg:overflow-y-auto">
        <div className="flex flex-col gap-cs-6 max-lg:hidden">
          {NAV.map((g) => (
            <div key={g.title} className="flex flex-col gap-cs-1">
              <p className="mb-cs-1 text-overline text-text-tertiary uppercase">{g.title}</p>
              <ul className="flex flex-col gap-cs-0-5">
                {g.items.map((i) => (
                  <li key={i.href}>
                    <Link href={i.href} aria-current={i.href === current ? "page" : undefined} className={cn("block rounded-sm px-cs-2 py-cs-1 text-body-s", i.href === current ? "bg-surface-raised text-text-primary shadow-[inset_2px_0_0_var(--cs-text-primary)]" : "text-text-secondary hover:text-text-primary", focusRing)}>
                      {i.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <details className="rounded-md bg-surface-raised shadow-[inset_0_0_0_1px_var(--cs-border-subtle)] lg:hidden">
          <summary className={cn("cursor-pointer list-none rounded-md px-cs-3 py-cs-2 text-label-m text-text-primary", focusRing)}>Contents</summary>
          <div className="flex flex-col gap-cs-4 px-cs-3 pb-cs-3">
            {NAV.map((g) => (
              <div key={g.title}>
                <p className="mb-cs-1 text-overline text-text-tertiary uppercase">{g.title}</p>
                <ul className="flex flex-wrap gap-x-cs-3 gap-y-cs-1">
                  {g.items.map((i) => <li key={i.href}><Link href={i.href} aria-current={i.href === current ? "page" : undefined} className={cn("inline-flex min-h-6 items-center rounded-sm text-body-s", i.href === current ? "text-text-primary underline" : "text-text-secondary", focusRing)}>{i.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
        </details>
      </nav>
      <article className="flex min-w-0 flex-col gap-cs-12">{children}</article>
    </div>
  );
}

export function PageHeader({ overline, title, lede, children }: { overline: string; title: string; lede?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <header className="flex flex-col gap-cs-4">
      <p className="text-overline text-text-tertiary uppercase">{overline}</p>
      <h1 className="text-display-l text-text-primary max-md:text-heading-1">{title}</h1>
      {lede ? <p className="max-w-[680px] text-body-l text-text-secondary">{lede}</p> : null}
      {children}
    </header>
  );
}

export function Prose({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn("flex max-w-[680px] flex-col gap-cs-3 text-body-m text-text-secondary [&_code]:font-mono [&_code]:text-data-s [&_code]:text-text-primary [&_strong]:font-medium [&_strong]:text-text-primary", className)}>{children}</div>;
}
