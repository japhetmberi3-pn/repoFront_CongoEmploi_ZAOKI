"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, use } from "react";
import { ArrowLeft, Printer } from "lucide-react";
import type { InvoiceDetail } from "@/lib/types";
import { INVOICE_STATUS_LABELS, PAYMENT_METHOD_LABELS, formatDate, formatMoney } from "@/lib/format";
import { useApi } from "@/lib/use-api";
import { useAuth } from "@/components/auth-provider";
import { LogoMark } from "@/components/logo";
import { Alert, Button, Skeleton, StatusBadge } from "@/components/ui";

function InvoiceInner({ id }: { id: string }) {
  const params = useSearchParams();
  const { user } = useAuth();
  const companyId = Number(params.get("entreprise")) || user?.companies[0]?.id;
  const { data, error } = useApi<{ data: InvoiceDetail }>(companyId ? `/companies/${companyId}/invoices/${id}` : null);

  if (error) return <Alert>{error.message}</Alert>;
  if (!data) return <Skeleton className="h-[600px]" />;
  const inv = data.data;
  const c = inv.customer;

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link href="/recruteur/abonnement" className="inline-flex items-center gap-1.5 text-sm font-medium text-ink/60 hover:text-ink">
          <ArrowLeft className="size-4" /> Abonnement et factures
        </Link>
        <Button variant="secondary" onClick={() => window.print()}><Printer className="size-4" /> Imprimer / PDF</Button>
      </div>

      {/* Document imprimable */}
      <article className="invoice-sheet rounded-2xl bg-white p-8 ring-1 ring-black/[0.08] sm:p-12">
        <div className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-3">
            <LogoMark className="size-12" />
            <div>
              <p className="font-display text-2xl font-bold tracking-[0.14em]">{inv.issuer.name}</p>
              <p className="text-xs text-ink/50">Plateforme de recrutement — Congo-Brazzaville</p>
            </div>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-widest text-ink/50">Facture</p>
            <p className="font-display text-xl font-semibold">{inv.number}</p>
            <div className="mt-2"><StatusBadge status={inv.status} label={inv.status_label ?? INVOICE_STATUS_LABELS[inv.status]} /></div>
          </div>
        </div>

        <section className="mt-10 grid gap-6 text-sm sm:grid-cols-2">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-ink/45">Facturé à</p>
            <p className="font-semibold">{c.legal_name ?? c.public_name}</p>
            {c.legal_name && c.legal_name !== c.public_name && <p>{c.public_name}</p>}
            {c.registration_number && <p>RCCM : {c.registration_number}</p>}
            {c.address && <p>{c.address}</p>}
            {c.email && <p>{c.email}</p>}
            {c.phone && <p>{c.phone}</p>}
          </div>
          <dl className="grid grid-cols-2 gap-x-4 gap-y-1 sm:justify-self-end">
            <dt className="text-ink/50">Date d&apos;émission</dt><dd className="font-medium">{formatDate(inv.issued_at)}</dd>
            {inv.due_at && <><dt className="text-ink/50">Échéance</dt><dd className="font-medium">{formatDate(inv.due_at)}</dd></>}
            {inv.paid_at && <><dt className="text-ink/50">Payée le</dt><dd className="font-medium">{formatDate(inv.paid_at)}</dd></>}
            {inv.payment_method && <><dt className="text-ink/50">Paiement</dt><dd className="font-medium">{PAYMENT_METHOD_LABELS[inv.payment_method] ?? inv.payment_method}</dd></>}
            {inv.payment_reference && <><dt className="text-ink/50">Référence</dt><dd className="font-medium">{inv.payment_reference}</dd></>}
          </dl>
        </section>

        <table className="mt-10 w-full text-sm">
          <thead>
            <tr className="border-b border-black/10 text-left text-xs uppercase tracking-wide text-ink/45">
              <th className="py-2">Désignation</th>
              <th className="py-2 text-right">Montant</th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-black/[0.06]">
              <td className="py-4">{inv.label}</td>
              <td className="py-4 text-right tabular-nums">{formatMoney(inv.amount, inv.currency)}</td>
            </tr>
          </tbody>
          <tfoot>
            <tr>
              <td className="pt-4 text-right font-semibold">Total</td>
              <td className="pt-4 text-right font-display text-xl font-semibold tabular-nums">{formatMoney(inv.amount, inv.currency)}</td>
            </tr>
          </tfoot>
        </table>

        {inv.payment_instructions && (
          <div className="mt-10 rounded-xl bg-paper p-4 text-sm">
            <p className="mb-1 font-semibold">Modalités de paiement</p>
            <p className="text-ink/70">{inv.payment_instructions}</p>
            <p className="mt-1 text-ink/70">Indiquez le numéro <strong>{inv.number}</strong> en référence de votre paiement.</p>
          </div>
        )}
        <p className="mt-10 text-xs text-ink/45">Montants exprimés en francs CFA (XAF). Document généré par la plateforme ZAOKI.</p>
      </article>
    </>
  );
}

export default function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense>
      <InvoiceInner id={id} />
    </Suspense>
  );
}
