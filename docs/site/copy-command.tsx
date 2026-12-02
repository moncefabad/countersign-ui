"use client";
import * as React from "react";
import { Check, Copy } from "lucide-react";
import { IconButton } from "@/registry/countersign/ui/button";

export function CopyCommand({ command }: { command: string }) {
  const [copied, setCopied] = React.useState(false);
  return (
    <div className="flex items-center gap-cs-2 rounded-md bg-surface-inset py-cs-1 pr-cs-1 pl-cs-3 shadow-[inset_0_0_0_1px_var(--cs-border-subtle)]">
      <code className="min-w-0 flex-1 overflow-x-auto text-code-m font-mono whitespace-nowrap text-text-primary">{command}</code>
      <IconButton
        icon={copied ? Check : Copy}
        aria-label={copied ? "Copied" : "Copy install command"}
        size="sm"
        onClick={async () => {
          try { await navigator.clipboard.writeText(command); setCopied(true); setTimeout(() => setCopied(false), 1600); } catch {}
        }}
      />
      <span role="status" className="sr-only">{copied ? "Copied to clipboard" : ""}</span>
    </div>
  );
}
