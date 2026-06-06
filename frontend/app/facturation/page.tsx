'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddInvoiceModal from '@/components/dashboard/AddInvoiceModal';
import InvoicePreviewModal from '@/components/dashboard/InvoicePreviewModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2, Eye } from 'lucide-react';

interface Invoice {
  id: number;
  reference: string;
  client: string;
  amount: number;
  status: string;
  date: string;
}

export default function BillingPage() {
  const { hasRole } = useAuth();
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadInvoices = () => {
    fetch(apiUrl('invoices'))
      .then(res => res.json())
      .then(data => {
        setInvoices(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadInvoices();

    const handleInvoiceAdded = (newInvoice: Invoice) => {
      setInvoices(prev => [newInvoice, ...prev]);
    };

    socket.on('invoice:added', handleInvoiceAdded);

    return () => {
      socket.off('invoice:added', handleInvoiceAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cette facture ?')) return;
    try {
      const res = await fetch(apiUrl(`invoices/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setInvoices(prev => prev.filter(inv => inv.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <DashboardShell active="facturation">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouvelle facture
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Factures impayées" value={invoices.filter(i => i.status === 'Impayée' || i.status === 'Relance').length.toString()} accent="red" subtitle="Total" />
          <StatCard title="Paiements reçus" value={invoices.filter(i => i.status === 'Payée').length.toString()} accent="green" subtitle="Total" />
          <StatCard title="Devis ouverts" value={invoices.filter(i => i.status === 'En attente').length.toString()} accent="orange" subtitle="À relancer" />
          <StatCard title="Revenu total" value={`${invoices.filter(i => i.status === 'Payée').reduce((acc, curr) => acc + curr.amount, 0).toLocaleString('fr-FR')} $`} accent="blue" subtitle="Encaissé" />
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">Factures récentes</h2>
          </div>
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Facture</th>
                <th className="px-5 py-4">Client</th>
                <th className="px-5 py-4">Montant</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des factures...
                  </td>
                </tr>
              ) : invoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
                    Aucune facture
                  </td>
                </tr>
              ) : (
                invoices.map((invoice) => (
                  <tr key={invoice.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{invoice.reference}</td>
                    <td className="px-5 py-4 text-brand-muted">{invoice.client}</td>
                    <td className="px-5 py-4 font-semibold text-brand-heading">{invoice.amount.toLocaleString('fr-FR')} $</td>
                    <td className="px-5 py-4 text-brand-muted">{invoice.date}</td>
                    <td className="px-5 py-4 font-semibold">
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        invoice.status === 'Payée' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' :
                        invoice.status === 'Impayée' ? 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400' :
                        invoice.status === 'Relance' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' :
                        'bg-[var(--table-head)] text-brand-muted'
                      }`}>
                        {invoice.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => setSelectedInvoice(invoice)}
                        className="mr-2 rounded-lg p-1.5 text-blue-500 hover:bg-blue-500/10"
                        title="Voir la facture"
                      >
                        <Eye size={16} />
                      </button>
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
                ))
              )}
            </tbody>
          </table>
        </section>
      </div>

      <AddInvoiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
      
      <InvoicePreviewModal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        invoice={selectedInvoice}
      />
    </DashboardShell>
  );
}
