import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PARITY_SLUGS } from "@/docs/parity/specimens";
import { ParityView } from "@/docs/parity/view";

// Internal tooling: renders each core component in the same variant grid as its Figma set, so
// scripts/parity.mjs can screenshot it next to the Figma export. Not linked from the docs.
export const metadata: Metadata = { title: "Parity", robots: { index: false, follow: false } };
export const dynamicParams = false;
export function generateStaticParams() {
  return PARITY_SLUGS.map((slug) => ({ slug }));
}

export default async function ParityPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!PARITY_SLUGS.includes(slug)) notFound();
  return (
    <Suspense>
      <ParityView slug={slug} />
    </Suspense>
  );
}
