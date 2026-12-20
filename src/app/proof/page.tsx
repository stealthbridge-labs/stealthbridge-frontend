import type { Metadata } from "next";
import { ProofPage } from "@/components/site/proof-page";
import { readProof } from "@/lib/proof";

const title = "Proof: check what runs on Testnet";
const description = "Which contracts StealthBridge uses on Stellar Testnet, whether their code is the version we checked, and the latest public check results.";
export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/proof" },
  openGraph: { title: title + " | StealthBridge", description, url: "/proof", type: "website" },
};
export default async function Page() { return <ProofPage proof={await readProof()} />; }
