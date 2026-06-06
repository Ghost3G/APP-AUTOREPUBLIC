'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import {
  VAT_RATE,
  computeInvoiceAmounts,
  downloadElementAsPdf,
  formatInvoiceMoney,
} from '@/src/lib/invoice';

export interface InvoiceData {
  id: number;
  reference: string;
  client: string;
  amount: number;
  status: string;
  date: string;
}

type InvoicePreviewModalProps = {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceData | null;
};

const COMPANY = {
  name: 'AUTO REPUBLIC',
  address: '123 Av. Commandement, Gombe',
  city: 'Kinshasa, RDC',
  email: 'contact@autorepublic.com',
  phone: '+243 000 000 000',
  idNat: 'ID NAT — AUTO REPUBLIC',
};

function readAppSettings(): { currency: string; companyName: string } {
  if (typeof window === 'undefined') return { currency: 'USD', companyName: COMPANY.name };
  try {
    const raw = localStorage.getItem('ar_app_settings');
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        currency: parsed.currency ?? 'USD',
        companyName: parsed.companyName ?? COMPANY.name,
      };
    }
  } catch {
    // ignore
  }
  return { currency: 'USD', companyName: COMPANY.name };
}

function statusBadgeClass(status: string): string {
  if (status === 'Payée') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
  if (status === 'Annulée') return 'bg-slate-100 text-slate-600 border-slate-200';
  return 'bg-amber-50 text-amber-800 border-amber-200';
}

export default function InvoicePreviewModal({ isOpen, onClose, invoice }: InvoicePreviewModalProps) {
  const printRef = useRef<HTMLDivElement>(null);
  const [currency, setCurrency] = useState('USD');
  const [companyName, setCompanyName] = useState(COMPANY.name);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const settings = readAppSettings();
      setCurrency(settings.currency);
      setCompanyName(settings.companyName);
    }
  }, [isOpen]);

  if (!isOpen || !invoice) return null;

  const { ht, tva, ttc } = computeInvoiceAmounts(invoice.amount);
  const fmt = (n: number) => formatInvoiceMoney(n, currency);

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      await downloadElementAsPdf(printRef.current, `facture-${invoice.reference}.pdf`);
    } catch (err) {
      console.error(err);
      alert('Impossible de générer le PDF. Utilisez « Imprimer » puis « Enregistrer au format PDF ».');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm print:static print:block print:bg-white print:p-0">
      <div className="relative flex max-h-[90vh] w-full max-w-[calc(210mm+2rem)] flex-col rounded-3xl bg-brand-canvas shadow-2xl print:h-auto print:max-h-none print:max-w-none print:rounded-none print:bg-white print:shadow-none">
        <div className="flex items-center justify-between border-b border-brand-border bg-brand-surface p-4 print:hidden">
          <h2 className="text-lg font-semibold text-brand-heading">Aperçu — {invoice.reference}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="flex items-center gap-2 rounded-full bg-brand-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-red-600 disabled:opacity-60"
            >
              {isGeneratingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {isGeneratingPdf ? 'Génération…' : 'Télécharger PDF'}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-full bg-brand-heading px-4 py-2 text-sm font-semibold text-white transition hover:bg-black"
            >
              <Printer size={16} />
              Imprimer
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[var(--table-head)] p-2 text-brand-heading transition hover:bg-[var(--hover-subtle)]"
              aria-label="Fermer"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex justify-center overflow-y-auto p-6 print:overflow-visible print:p-0">
          <div
            ref={printRef}
            id="invoice-print-area"
            className="invoice-a4 relative mx-auto box-border flex min-h-[297mm] flex-col overflow-hidden bg-white shadow-md print:shadow-none"
          >
            {/* Bandeau supérieur */}
            <div className="h-2 bg-gradient-to-r from-[#e31b23] via-[#c41920] to-[#111827]" />

            {/* En-tête */}
            <div className="relative bg-gradient-to-br from-[#111827] via-[#1a1f2e] to-[#111827] px-6 pb-6 pt-5 text-white">
              <div className="absolute -right-8 -top-8 h-32 w-32 rounded-full bg-[#e31b23]/20 blur-2xl" />
              <div className="relative flex items-start justify-between gap-6">
                <div className="flex items-start gap-4">
                  <div className="flex h-[72px] w-[72px] shrink-0 items-center justify-center rounded-xl border border-white/10 bg-white p-2 shadow-lg">
                    <img src="/logo.png" alt="Auto Republic" className="h-full w-full object-contain" />
                  </div>
                  <div>
                    <p className="text-lg font-bold uppercase tracking-wider text-white">{companyName}</p>
                    <p className="mt-2 text-xs leading-relaxed text-slate-300">
                      {COMPANY.address}
                      <br />
                      {COMPANY.city}
                    </p>
                    <p className="mt-2 text-xs text-[#fca5a5]">
                      {COMPANY.email} · {COMPANY.phone}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.35em] text-[#e31b23]">Document</p>
                  <h2 className="mt-1 text-4xl font-black uppercase tracking-tight text-white">
                    Fact<span className="text-[#e31b23]">ure</span>
                  </h2>
                  <div className="mt-4 inline-block rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-left text-xs backdrop-blur-sm">
                    <p className="text-slate-400">N° facture</p>
                    <p className="mt-0.5 font-mono text-sm font-bold text-white">{invoice.reference}</p>
                    <div className="my-2 h-px bg-white/10" />
                    <p className="text-slate-400">Date d&apos;émission</p>
                    <p className="mt-0.5 font-semibold text-white">
                      {new Date(invoice.date).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Infos client + statut */}
            <div className="grid gap-4 px-6 py-6 sm:grid-cols-2">
              <div className="rounded-xl border border-red-100 border-l-4 border-l-[#e31b23] bg-gradient-to-br from-red-50 to-white p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-[#e31b23]">Facturé à</p>
                <p className="mt-2 text-xl font-bold text-[#111827]">{invoice.client}</p>
                <p className="mt-1 text-xs text-slate-500">Client Auto Republic</p>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-slate-200 bg-slate-50 p-5">
                <p className="text-[10px] font-bold uppercase tracking-[0.25em] text-slate-400">Statut du dossier</p>
                <div className="mt-3 flex items-center gap-3">
                  <span
                    className={`inline-flex rounded-full border px-3 py-1 text-xs font-bold uppercase tracking-wide ${statusBadgeClass(invoice.status)}`}
                  >
                    {invoice.status}
                  </span>
                  <span className="text-xs text-slate-500">TVA {Math.round(VAT_RATE * 100)}% incluse</span>
                </div>
              </div>
            </div>

            {/* Tableau lignes */}
            <div className="px-6">
              <table className="w-full overflow-hidden rounded-xl text-left text-sm shadow-sm">
                <thead>
                  <tr className="bg-gradient-to-r from-[#e31b23] to-[#b01221] text-white">
                    <th className="px-4 py-3.5 text-xs font-bold uppercase tracking-wider">Description</th>
                    <th className="px-4 py-3.5 text-right text-xs font-bold uppercase tracking-wider">Qté</th>
                    <th className="px-4 py-3.5 text-right text-xs font-bold uppercase tracking-wider">P.U. HT</th>
                    <th className="px-4 py-3.5 text-right text-xs font-bold uppercase tracking-wider">Total HT</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-slate-100 bg-white">
                    <td className="px-4 py-5">
                      <p className="font-semibold text-[#111827]">Prestations Auto Republic</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Services garage, showroom ou prestations selon dossier client.
                      </p>
                    </td>
                    <td className="px-4 py-5 text-right font-medium text-slate-700">1</td>
                    <td className="px-4 py-5 text-right text-slate-700">{fmt(ht)}</td>
                    <td className="px-4 py-5 text-right font-bold text-[#111827]">{fmt(ht)}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Totaux */}
            <div className="mt-6 flex justify-end px-6">
              <div className="w-full max-w-xs overflow-hidden rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  <span>Sous-total HT</span>
                  <span className="font-medium">{fmt(ht)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 px-4 py-3 text-sm text-slate-600">
                  <span>TVA ({Math.round(VAT_RATE * 100)}%)</span>
                  <span className="font-medium text-amber-700">{fmt(tva)}</span>
                </div>
                <div className="flex justify-between bg-gradient-to-r from-[#111827] to-[#1f2937] px-4 py-4 text-base font-bold text-white">
                  <span>Total TTC</span>
                  <span className="text-[#fca5a5]">{fmt(ttc)}</span>
                </div>
              </div>
            </div>

            {/* Pied de page */}
            <div className="mt-auto">
              <div className="mx-6 h-px bg-gradient-to-r from-transparent via-[#e31b23]/40 to-transparent" />
              <div className="px-6 py-6 text-center">
                <p className="text-sm font-semibold text-[#111827]">Merci pour votre confiance.</p>
                <p className="mt-1 text-xs text-slate-500">
                  Facture payable à réception · Pénalités de retard applicables selon conditions générales.
                </p>
                <p className="mt-3 text-[10px] font-semibold uppercase tracking-widest text-[#e31b23]">
                  {companyName} · {COMPANY.idNat}
                </p>
              </div>
              <div className="h-1.5 bg-gradient-to-r from-[#111827] via-[#e31b23] to-[#111827]" />
            </div>
          </div>
        </div>
      </div>

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .invoice-a4 {
          width: 210mm;
          min-height: 297mm;
          padding: 0;
          box-sizing: border-box;
        }
        @media print {
          @page {
            size: A4 portrait;
            margin: 0;
          }
          body * { visibility: hidden; }
          #invoice-print-area, #invoice-print-area * { visibility: visible; }
          #invoice-print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 210mm;
            min-height: 297mm;
            padding: 0;
            margin: 0;
            box-shadow: none;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `,
        }}
      />
    </div>
  );
}
