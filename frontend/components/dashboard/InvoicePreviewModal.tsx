'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Printer, X } from 'lucide-react';
import {
  VAT_RATE,
  computeInvoiceAmounts,
  downloadElementAsPdf,
  formatInvoiceMoney,
  normalizeInvoiceDocType,
  normalizeInvoiceSite,
  type InvoiceRecord,
} from '@/src/lib/invoice';
import {
  defaultCompanyLegal,
  formatCompanyLegalFooter,
  formatCompanyLegalLines,
  readCompanyLegalInfo,
  type CompanyLegalInfo,
} from '@/src/lib/company';
import { A4Frame } from '@/components/print/A4Frame';
import Attachments from '@/components/ui/Attachments';
import { useUi } from '@/src/lib/i18n/ui';
import { SITES, siteAddress, siteLabel } from '@/src/lib/sites';
import { useLocale } from '@/src/lib/localeContext';

export type InvoiceData = InvoiceRecord;

type InvoicePreviewModalProps = {
  isOpen: boolean;
  onClose: () => void;
  invoice: InvoiceData | null;
};

export default function InvoicePreviewModal({ isOpen, onClose, invoice }: InvoicePreviewModalProps) {
  const printRef = useRef<HTMLElement>(null);
  const { locale } = useLocale();
  const ui = useUi();
  const [company, setCompany] = useState<CompanyLegalInfo>(defaultCompanyLegal);
  const [currency, setCurrency] = useState('USD');
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const legal = readCompanyLegalInfo();
      setCompany(legal);
      try {
        const raw = localStorage.getItem('ar_app_settings');
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed.currency) setCurrency(parsed.currency);
        }
      } catch {
        // ignore
      }
    }
  }, [isOpen]);

  if (!isOpen || !invoice) return null;

  const docType = normalizeInvoiceDocType(invoice.doc_type);
  const site = normalizeInvoiceSite(invoice.site);
  const siteMeta = (SITES as Record<string, { fullLabel: Record<string, string>; address: Record<string, string> } | undefined>)[site];
  const isProforma = docType === 'proforma';
  const lineDescription = invoice.description?.trim() || 'Prestations Auto Rechange';
  const parsedLines = (invoice.lines || '').split('\n').map((raw) => {
    const [name, qty, price] = raw.split(';').map((part) => part.trim());
    const quantity = Number(qty) || 0;
    const unit = Number(price) || 0;
    return name ? { name, quantity, unit, total: quantity * unit } : null;
  }).filter((row): row is { name: string; quantity: number; unit: number; total: number } => Boolean(row));
  const { ht, tva, ttc } = computeInvoiceAmounts(invoice.amount);
  const fmt = (n: number) => formatInvoiceMoney(n, currency);
  const legalLines = formatCompanyLegalLines(company);
  const issued = (() => {
    const parsed = new Date(invoice.date);
    return Number.isNaN(parsed.getTime())
      ? invoice.date
      : parsed.toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' });
  })();

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (!printRef.current || isGeneratingPdf) return;
    setIsGeneratingPdf(true);
    try {
      await downloadElementAsPdf(
        printRef.current,
        `${isProforma ? 'proforma' : 'facture'}-${invoice.reference}.pdf`
      );
    } catch (err) {
      console.error(err);
      alert('Impossible de générer le PDF. Utilisez « Imprimer » puis « Enregistrer au format PDF ».');
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center overflow-y-auto bg-black/60 p-4 backdrop-blur-sm print:static print:block print:bg-white print:p-0">
      <div className="relative flex max-h-[90vh] w-full max-w-[calc(210mm+2rem)] flex-col rounded-3xl bg-brand-canvas shadow-2xl print:h-auto print:max-h-none print:max-w-none print:rounded-none print:bg-white print:shadow-none">
        <div className="flex items-center justify-between border-b border-brand-border bg-brand-surface p-4 print:hidden">
          <h2 className="text-lg font-semibold text-brand-heading">
            Aperçu — {isProforma ? 'Proforma' : 'Facture'} {invoice.reference}
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isGeneratingPdf}
              className="flex items-center gap-2 rounded-full bg-brand-red px-4 py-2 text-sm font-semibold text-white transition hover:bg-[#08356a] disabled:opacity-60"
            >
              {isGeneratingPdf ? <Loader2 size={16} className="animate-spin" /> : <Download size={16} />}
              {isGeneratingPdf ? ui.adding : ui.downloadPdf}
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-2 rounded-full bg-brand-heading px-4 py-2 text-sm font-semibold text-white transition hover:bg-black"
            >
              <Printer size={16} />
              {ui.print}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full bg-[var(--table-head)] p-2 text-brand-heading transition hover:bg-[var(--hover-subtle)]"
              aria-label={ui.close}
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="flex justify-center overflow-y-auto p-6 print:overflow-visible print:p-0">
          <A4Frame
            ref={printRef}
            kicker={isProforma ? 'Devis estimatif' : 'Document commercial'}
            title={isProforma ? 'Proforma' : 'Facture'}
            reference={invoice.reference}
            date={issued}
            company={company}
            siteLine={siteMeta ? `${siteMeta.fullLabel[locale]} — ${siteMeta.address[locale]}` : `${siteLabel(site, locale, true)}${siteAddress(site, locale) ? ` — ${siteAddress(site, locale)}` : ''}`}
            footer={[formatCompanyLegalFooter(company), isProforma ? 'Validité 30 jours' : 'Payable à réception'].filter(Boolean).join(' · ')}
          >
            <div className="a4-grid">
              <div className="a4-card">
                <h3>{ui.billedTo}</h3>
                <p><strong>{invoice.client}</strong></p>
                <p className="muted">{lineDescription}</p>
              </div>
              <div className="a4-card">
                <h3>{ui.issuer}</h3>
                <p><strong>{siteLabel(site, locale, true)}</strong></p>
                <p className="muted">{invoice.status} · TVA {Math.round(VAT_RATE * 100)} % incluse{legalLines.length ? ` · ${legalLines.join(' · ')}` : ''}</p>
              </div>
            </div>
            <table className="a4-table">
              <thead>
                <tr>
                  <th>{ui.designation}</th>
                  <th className="num">{ui.qty}</th>
                  <th className="num">{ui.price}</th>
                  <th className="num">{ui.total}</th>
                </tr>
              </thead>
              <tbody>
                {(parsedLines.length ? parsedLines : [{ name: lineDescription, quantity: 1, unit: ht, total: ht }]).map((row) => (
                  <tr key={row.name}>
                    <td>{row.name}</td>
                    <td className="num">{row.quantity}</td>
                    <td className="num">{fmt(row.unit)}</td>
                    <td className="num">{fmt(row.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="a4-total">
              <div className="a4-row"><span>Sous-total HT</span><span>{fmt(ht)}</span></div>
              <div className="a4-row"><span>TVA {Math.round(VAT_RATE * 100)} %</span><span>{fmt(tva)}</span></div>
              <div className="a4-row a4-grand"><span>Total TTC</span><b>{fmt(ttc)}</b></div>
            </div>
            <p className="a4-note">
              {isProforma
                ? 'Document proforma à titre informatif. Il devient une facture après validation.'
                : 'Merci pour votre confiance. Facture payable à réception.'}
            </p>
          </A4Frame>
        </div>
      </div>

      <div className="mx-auto mt-4 w-full max-w-[210mm] rounded-2xl border border-brand-border bg-brand-surface p-4 print:hidden">
        <Attachments entity="invoice" entityId={invoice.id} />
      </div>
    </div>
  );
}
