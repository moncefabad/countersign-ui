"use client";
import * as React from "react";
import { cn, focusRing, scrollRegionProps, useOverflowX } from "@/registry/countersign/lib/utils";

/** A sideways-scrolling box for wide docs tables: focusable and labelled only while it overflows. */
export function ScrollX({ label, className, children }: { label: string; className?: string; children: React.ReactNode }) {
  const [ref, overflows] = useOverflowX<HTMLDivElement>();
  return (
    <div ref={ref} {...scrollRegionProps(overflows, label)} className={cn("relative overflow-x-auto", focusRing, className)}>
      {children}
    </div>
  );
}
