"use client";
import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { SlidersHorizontal } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

type Option = { value: string; label: string };

function Segmented({ legend, name, options, value, onChange}: { legend: string; name: string; options: Option[]; value: string; onChange: (v: string) => void }) {
  return (
    <fieldset className={"flex items-center justify-between gap-cs-2"}>
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden="true" className={"text-label-m text-text-secondary"}>{legend}</span>
      <div className="flex rounded-pill bg-surface-track p-[3px]">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "relative flex h-control-height-sm cursor-pointer items-center rounded-pill px-cs-2 text-label-s has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-focus-ring",
              value === o.value ? "bg-surface-track-selected text-text-primary" : "text-text-unselected hover:text-text-primary",
            )}
          >
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} className="sr-only" />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

const EVENT = "cs-settings";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(EVENT, cb); window.removeEventListener("storage", cb); };
};
const read = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

// Settings live in localStorage (read before paint by the theme script) and in attributes on <html>.
function useSetting(key: string, attr: string, fallback: string, apply: (v: string) => string | null) {
  const value = React.useSyncExternalStore(subscribe, () => read(key) ?? fallback, () => fallback);
  const update = (v: string) => {
    const a = apply(v);
    if (a) document.documentElement.setAttribute(attr, a); else document.documentElement.removeAttribute(attr);
    try { localStorage.setItem(key, v); } catch {}
    window.dispatchEvent(new Event(EVENT));
  };
  return [value, update] as const;
}

export function SiteSettings() {
  const [theme, setTheme] = useSetting("cs-theme", "data-theme", "system", (v) => (v === "system" ? null : v));
  const [density, setDensity] = useSetting("cs-density", "data-density", "compact", (v) => (v === "comfortable" ? "comfortable" : null));
  const [motion, setMotion] = useSetting("cs-motion", "data-motion", "system", (v) => (v === "reduce" ? "reduce" : null));
  const groups = (
    <>
      <Segmented legend="Theme" name="theme" value={theme} onChange={setTheme} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }]} />
      <Segmented legend="Density" name="density" value={density} onChange={setDensity} options={[{ value: "compact", label: "Compact" }, { value: "comfortable", label: "Comfortable" }]} />
      <Segmented legend="Motion" name="motion" value={motion} onChange={setMotion} options={[{ value: "system", label: "System" }, { value: "reduce", label: "Reduce" }]} />
    </>
  );
  return (
    <>
      {/* One Display button at every width (keyboard: Enter opens, Tab moves, Esc closes and returns focus). Icon only on phones. */}
      <PopoverPrimitive.Root>
        <PopoverPrimitive.Trigger aria-label="Display" className={cn("inline-flex h-control-height-md items-center gap-cs-1-5 rounded-pill px-cs-3 text-label-m text-text-secondary hover:bg-surface-hover hover:text-text-primary max-md:px-cs-2", focusRing)}>
          <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
          <span className="max-md:hidden">Display</span>
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="end"
            sideOffset={8}
            aria-label="Display settings"
            className="z-50 flex w-[min(320px,calc(100vw-32px))] flex-col gap-cs-3 rounded-md bg-surface-overlay p-cs-4 inset-ring inset-ring-border-default shadow-floating outline-none data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)] reduce-motion:animate-none"
          >
            {groups}
          </PopoverPrimitive.Content>
        </PopoverPrimitive.Portal>
      </PopoverPrimitive.Root>
    </>
  );
}

export function SkipLink() {
  return (
    <a href="#main" className={cn("sr-only rounded-pill bg-surface-overlay px-cs-3 py-cs-2 text-label-m focus:not-sr-only focus:fixed focus:top-cs-2 focus:left-cs-2 focus:z-50", focusRing)}>
      Skip to content
    </a>
  );
}
