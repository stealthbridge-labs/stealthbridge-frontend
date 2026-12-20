import type { Metadata } from "next";
import { DocsIndex } from "@/components/site/docs-page";

const title = "Docs for users and developers";
const description = "Short guides to StealthBridge on Stellar Testnet: getting started, privacy, recovery, business basics and the SDK.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/docs" },
  openGraph: { title: title + " | StealthBridge", description, url: "/docs", type: "website" },
};
export default function Page() { return <DocsIndex />; }
