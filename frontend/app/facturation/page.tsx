'use client';

import { apiFetch, convertProformaToInvoice } from '@/src/lib/api';
import { useMemo, useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddInvoiceModal from '@/components/dashboard/AddInvoiceModal';
import InvoicePreviewModal, { type InvoiceData } from '@/components/dashboard/InvoicePreviewModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2, Eye, FileText, FilePlus2, ArrowRightLeft } from 'lucide-react';
import { normalizeInvoiceDocType } from '@/src/lib/invoice';
import { normalizeExpenseSite } from '@/src/lib/sites';
import { useStatusLabel, useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import { siteLabel } from '@/src/lib/sites';

type DocFilter = 'all' | 'facture' | 'proforma';
type SiteFilter = 'all' | string;

export default function BillingPage() {
  const { hasRole } = useAuth();
  const { sites } = useSiteCatalog();
  const ui = useUi();
  const statusLabel = useStatusLabel();
  const [invoices, setInvoices] = useState<InvoiceData[]>([]);
  const [isInvoiceModalOpen, setIsInvoiceModalOpen] = useState(false);
  const [isProformaModalOpen, setIsProformaModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [docFilter, setDocFilter] = useState<DocFilter>('all');
  const [siteFilter, setSiteFilter] = useState<SiteFilter>('all');

  const loadInvoices = () => {
    apiFetch('invoices')
      .then((res) => res.json())
      .then((data) => {
        setInvoices(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadInvoices();
    const handleInvoiceAdded = (newInvoice: InvoiceData) => {
      setInvoices((prev) => [newInvoice, ...prev]);
    };
    socket.on('invoice:added', handleInvoiceAdded);
    return () => {
      socket.off('invoice:added', handleInvoiceAdded);
    };
  }, []);

  const filteredInvoices = useMemo(() => {
    return invoices.filter((invoice) => {
      const docType = normalizeInvoiceDocType(invoice.doc_type);
      const site = normalizeExpenseSite(invoice.site ?? 'showroom') ?? 'showroom';
      const docOk = docFilter === 'all' || docType === docFilter;
      const siteOk = siteFilter === 'all' || site === siteFilter;
      return docOk && siteOk;
    });
  }, [invoices, docFilter, siteFilter]);

  const billableInvoices = useMemo(
    () => invoices.filter((i) => normalizeInvoiceDocType(i.doc_type) === 'facture'),
    [invoices]
  );

  const proformas = useMemo(
    () => invoices.filter((i) => normalizeInvoiceDocType(i.doc_type) === 'proforma'),
    [invoices]
  );

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer ce document ?')) return;
    try {
      const res = await apiFetch(`invoices/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setInvoices((prev) => prev.filter((inv) => inv.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleConvert = async (invoice: InvoiceData) => {
    if (!confirm(`Convertir la proforma ${invoice.reference} en facture ?`)) return;
    try {
      const updated = await convertProformaToInvoice(invoice.id);
      setInvoices((prev) => prev.map((inv) => (inv.id === invoice.id ? updated : inv)));
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Conversion impossible');
    }
  };

  const docTabs: { id: DocFilter; label: string }[] = [
    { id: 'all', label: ui.all },
    { id: 'facture', label: ui.invoice },
    { id: 'proforma', label: ui.quote },
  ];

  const siteTabs: { id: SiteFilter; label: string }[] = [
    { id: 'all', label: ui.allSitesTab },
    ...sites.map((site) => ({ id: site.id, label: site.label })),
  ];

  return (
    <DashboardShell active="facturation">
      <div className="space-y-6">
        <div className="flex flex-wrap justify-end gap-3">
          <button
            type="button"
            onClick={() => setIsProformaModalOpen(true)}
            className="btn-outline rounded-full"
          >
            <FilePlus2 size={16} />
            {ui.newProforma}
          </button>
          <button type="button" onClick={() => setIsInvoiceModalOpen(true)} className="btn-primary rounded-full">
            <FileText size={16} />
            {ui.newInvoice}
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title={ui.kpiUnpaid}
            value={billableInvoices.filter((i) => i.status === 'Impayée' || i.status === 'Relance').length.toString()}
            accent="red"
            subtitle={ui.outsideQuotes}
          />
          <StatCard
            title="Paiements reçus"
            value={billableInvoices.filter((i) => i.status === 'Payée').length.toString()}
            accent="green"
            subtitle="Factures payées"
          />
          <StatCard title="Proformas actives" value={proformas.length.toString()} accent="orange" subtitle="Devis en cours" />
          <StatCard
            title="Revenu encaissé"
            value={`${billableInvoices.filter((i) => i.status === 'Payée').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('fr-FR')} $`}
            accent="blue"
            subtitle="Factures uniquement"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {docTabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setDocFilter(id)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                docFilter === id
                  ? 'border-brand-red bg-brand-red text-white'
                  : 'border-brand-border bg-brand-surface text-brand-muted hover:bg-[var(--hover-subtle)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          {siteTabs.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => setSiteFilter(id)}
              className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${
                siteFilter === id
                  ? 'border-brand-heading bg-brand-heading text-white'
                  : 'border-brand-border bg-brand-surface text-brand-muted hover:bg-[var(--hover-subtle)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">{ui.recentDocs}</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm text-brand-heading">
              <thead className="table-head text-brand-muted">
                <tr>
                  <th className="px-5 py-4">{ui.reference}</th>
                  <th className="px-5 py-4">{ui.type}</th>
                  <th className="px-5 py-4">{ui.site}</th>
                  <th className="px-5 py-4">{ui.client}</th>
                  <th className="px-5 py-4">{ui.amount}</th>
                  <th className="px-5 py-4">{ui.date}</th>
                  <th className="px-5 py-4">{ui.status}</th>
                  <th className="px-5 py-4 text-right">{ui.actions}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-8 text-center text-brand-muted">
                      Chargement...
                    </td>
                  </tr>
                ) : filteredInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-8 text-center text-brand-muted">
                      Aucun document
                    </td>
                  </tr>
                ) : (
                  filteredInvoices.map((invoice) => {
                    const isProforma = normalizeInvoiceDocType(invoice.doc_type) === 'proforma';
                    const site = normalizeExpenseSite(invoice.site ?? 'showroom') ?? 'showroom';
                    return (
                      <tr key={invoice.id} className="border-b border-brand-border table-row-hover">
                        <td className="px-5 py-4 font-medium text-brand-heading">{invoice.reference}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex rounded-full px-2 py-1 text-xs font-semibold ${
                              isProforma
                                ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                                : 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-300'
                            }`}
                          >
                            {isProforma ? ui.quote : ui.invoice}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-brand-muted">{siteLabel(site, 'fr', true)}</td>
                        <td className="px-5 py-4 text-brand-muted">{invoice.client}</td>
                        <td className="px-5 py-4 font-semibold text-brand-heading">
                          {invoice.amount.toLocaleString('fr-FR')} $
                        </td>
                        <td className="px-5 py-4 text-brand-muted">{invoice.date}</td>
                        <td className="px-5 py-4 font-semibold">
                          <span
                            className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                              invoice.status === 'Payée'
                                ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400'
                                : invoice.status === 'Proforma'
                                  ? 'bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300'
                                  : invoice.status === 'Impayée'
                                    ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                                    : invoice.status === 'Relance'
                                      ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400'
                                      : 'bg-[var(--table-head)] text-brand-muted'
                            }`}
                          >
                            {statusLabel(invoice.status)}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => setSelectedInvoice(invoice)}
                            className="mr-2 rounded-lg p-1.5 text-blue-500 hover:bg-blue-500/10"
                            title="Aperçu"
                          >
                            <Eye size={16} />
                          </button>
                          {isProforma && hasRole(['ADMIN', 'SUPER_ADMIN', 'COMPTABLE']) && (
                            <button
                              onClick={() => handleConvert(invoice)}
                              className="mr-2 rounded-lg p-1.5 text-violet-600 hover:bg-violet-500/10"
                              title="Convertir en facture"
                            >
                              <ArrowRightLeft size={16} />
                            </button>
                          )}
                          {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                            <button
                              onClick={() => handleDelete(invoice.id)}
                              className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10"
                              title="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <AddInvoiceModal
        isOpen={isInvoiceModalOpen}
        onClose={() => setIsInvoiceModalOpen(false)}
        onSuccess={loadInvoices}
        docType="facture"
        defaultSite={siteFilter === 'all' ? 'showroom' : siteFilter}
      />

      <AddInvoiceModal
        isOpen={isProformaModalOpen}
        onClose={() => setIsProformaModalOpen(false)}
        onSuccess={loadInvoices}
        docType="proforma"
        defaultSite={siteFilter === 'all' ? 'showroom' : siteFilter}
      />

      <InvoicePreviewModal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        invoice={selectedInvoice}
      />
    </DashboardShell>
  );
}
