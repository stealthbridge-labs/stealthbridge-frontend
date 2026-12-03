import Link from "next/link";
import { Receipt as ReceiptIcon } from "lucide-react";
import { PageHeader } from "@/components/app/page-header";
import { EmptyState } from "@/components/ui/states";

/** Activity stays unavailable until browser-side note reads can verify confirmed payments. */
export function Activity() {
  return (
    <div className="sb-page">
      <PageHeader title="Activity" description="Your private payments, each with a receipt of what was private and what was public." />
      <section className="sb-panel">
        <EmptyState icon={<ReceiptIcon size={20} aria-hidden />} title="Activity unavailable"
          action={<Link href="/app/receive" className="sb-btn sb-btn-secondary">How receiving will work</Link>}>
          We can&apos;t read private payment history on this device yet. Payments will appear here only after Stellar confirms them.
        </EmptyState>
      </section>
    </div>
  );
}
