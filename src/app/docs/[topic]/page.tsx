import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DocPage } from "@/components/site/docs-page";
import { DOCS } from "@/lib/docs";

type Props = { params: Promise<{ topic: string }> };
const find = async ({ params }: Props) => { const { topic } = await params; return DOCS.find((d) => d.slug === topic); };

export async function generateMetadata(props: Props): Promise<Metadata> {
  const doc = await find(props);
  if (!doc) return {};
  const url = `/docs/${doc.slug}`;
  return { title: `${doc.title}: docs`, description: doc.description, alternates: { canonical: url }, openGraph: { title: `${doc.title} | StealthBridge docs`, description: doc.description, url, type: "article" } };
}
export default async function Page(props: Props) {
  const doc = await find(props);
  if (!doc) notFound();
  return <DocPage doc={doc} />;
}
