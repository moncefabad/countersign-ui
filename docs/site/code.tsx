import { cn, focusRing } from "@/registry/countersign/lib/utils";

export function Code({ children }: { children: string }) {
  return <pre tabIndex={0} className={cn("overflow-x-auto rounded-sm bg-surface-inset p-cs-3 text-code-m font-mono text-text-primary", focusRing)}><code>{children}</code></pre>;
}
