"use client";
import * as React from "react";
import { Popover as PopoverPrimitive } from "radix-ui";
import { SlidersHorizontal } from "lucide-react";
import { cn, focusRing } from "@/registry/countersign/lib/utils";

type Option = { value: string; label: string };

function Segmented({ legend, name, options, value, onChange, stacked = false }: { legend: string; name: string; options: Option[]; value: string; onChange: (v: string) => void; stacked?: boolean }) {
  return (
    <fieldset className={cn("flex items-center gap-cs-2", stacked && "justify-between")}>
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden="true" className={cn("text-label-s text-text-tertiary", stacked ? "inline" : "hidden lg:inline")}>{legend}</span>
      <div className="flex rounded-pill p-cs-0-5 shadow-[inset_0_0_0_1px_var(--cs-border-default)]">
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "relative flex h-control-height-sm cursor-pointer items-center rounded-pill px-cs-2 text-label-s has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-solid has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent-focus-ring",
              value === o.value ? "bg-surface-overlay text-text-primary shadow-[inset_0_0_0_1px_var(--cs-border-strong)]" : "text-text-secondary hover:text-text-primary",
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
  const groups = (suffix: string, stacked: boolean) => (
    <>
      <Segmented stacked={stacked} legend="Theme" name={`theme${suffix}`} value={theme} onChange={setTheme} options={[{ value: "dark", label: "Dark" }, { value: "light", label: "Light" }, { value: "system", label: "System" }]} />
      <Segmented stacked={stacked} legend="Density" name={`density${suffix}`} value={density} onChange={setDensity} options={[{ value: "compact", label: "Compact" }, { value: "comfortable", label: "Comfortable" }]} />
      <Segmented stacked={stacked} legend="Motion" name={`motion${suffix}`} value={motion} onChange={setMotion} options={[{ value: "system", label: "System" }, { value: "reduce", label: "Reduce" }]} />
    </>
  );
  return (
    <>
      {/* 768 px and up: the three settings inline. */}
      <div className="hidden flex-wrap items-center gap-cs-3 md:flex">{groups("", false)}</div>
      {/* Below 768 px: one Display button with the settings in a popover (keyboard: Enter opens, Tab moves, Esc closes and returns focus). */}
      <PopoverPrimitive.Root>
        <PopoverPrimitive.Trigger className={cn("inline-flex h-control-height-sm items-center gap-cs-1-5 rounded-pill px-cs-3 text-label-s text-text-primary shadow-[inset_0_0_0_1px_var(--cs-border-strong)] hover:bg-surface-overlay md:hidden", focusRing)}>
          <SlidersHorizontal aria-hidden="true" className="size-4" strokeWidth={1.5} absoluteStrokeWidth />
          Display
        </PopoverPrimitive.Trigger>
        <PopoverPrimitive.Portal>
          <PopoverPrimitive.Content
            align="end"
            sideOffset={8}
            aria-label="Display settings"
            className="z-50 flex w-[min(320px,calc(100vw-32px))] flex-col gap-cs-3 rounded-md bg-surface-overlay p-cs-4 shadow-[inset_0_0_0_1px_var(--cs-border-default),var(--cs-elevation-floating)] outline-none data-[state=open]:animate-[cs-fade-in_var(--cs-motion-duration-base)_var(--cs-motion-easing-enter)] reduce-motion:animate-none"
          >
            <p className="text-overline text-text-tertiary uppercase">Display</p>
            {groups("-menu", true)}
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
