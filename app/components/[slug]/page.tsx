import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { COMPONENTS, getComponent } from "@/docs/site/content";
import { DocPage } from "@/docs/site/doc-page";
import { EXAMPLES } from "@/docs/examples";

export const dynamicParams = false;

export function generateStaticParams() {
  return COMPONENTS.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const c = getComponent(slug);
  return c ? { title: c.name, description: c.summary } : {};
}

export default async function ComponentPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const entry = getComponent(slug);
  const Examples = EXAMPLES[slug];
  if (!entry || !Examples) notFound();
  return <DocPage entry={entry} examples={<Examples />} />;
}
