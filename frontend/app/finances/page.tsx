'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddTransactionModal from '@/components/dashboard/AddTransactionModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Transaction {
  id: number;
  reference: string;
  type: string;
  category: string;
  amount: number;
  description: string;
  date: string;
}

export default function FinancesPage() {
  const { hasRole } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadTransactions = () => {
    fetch(apiUrl('transactions'))
      .then(res => res.json())
      .then(data => {
        setTransactions(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadTransactions();

    const handleTransactionAdded = (newTransaction: Transaction) => {
      setTransactions(prev => [newTransaction, ...prev]);
    };

    socket.on('transaction:added', handleTransactionAdded);

    return () => {
      socket.off('transaction:added', handleTransactionAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cette transaction ?')) return;
    try {
      const res = await fetch(apiUrl(`transactions/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setTransactions(prev => prev.filter(trx => trx.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const totalEntrees = transactions.filter(t => t.type === 'Entrée').reduce((sum, t) => sum + t.amount, 0);
  const totalSorties = transactions.filter(t => t.type === 'Sortie').reduce((sum, t) => sum + t.amount, 0);
  const solde = totalEntrees - totalSorties;

  return (
    <DashboardShell active="caisse">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="btn-primary rounded-full"
          >
            Nouvelle transaction
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <StatCard title="Solde Actuel" value={`${solde.toLocaleString('fr-FR')} $`} accent={solde >= 0 ? "blue" : "red"} subtitle="Disponibilité" />
          <StatCard title="Total Entrées" value={`${totalEntrees.toLocaleString('fr-FR')} $`} accent="green" subtitle="Encaissements" />
          <StatCard title="Total Sorties" value={`${totalSorties.toLocaleString('fr-FR')} $`} accent="red" subtitle="Décaissements" />
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">Historique des transactions</h2>
          </div>
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Réf</th>
                <th className="px-5 py-4">Type</th>
                <th className="px-5 py-4">Catégorie</th>
                <th className="px-5 py-4">Description</th>
                <th className="px-5 py-4">Montant</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des transactions...
                  </td>
                </tr>
              ) : transactions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-brand-muted">
                    Aucune transaction
                  </td>
                </tr>
              ) : (
                transactions.map((trx) => (
                  <tr key={trx.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{trx.reference}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        trx.type === 'Entrée' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' : 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                      }`}>
                        {trx.type}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-brand-muted">{trx.category}</td>
                    <td className="px-5 py-4 text-brand-muted max-w-[200px] truncate">{trx.description}</td>
                    <td className={`px-5 py-4 font-semibold ${trx.type === 'Entrée' ? 'text-green-600' : 'text-red-600'}`}>
                      {trx.type === 'Entrée' ? '+' : '-'}{trx.amount.toLocaleString('fr-FR')} $
                    </td>
                    <td className="px-5 py-4 text-brand-muted">{trx.date}</td>
                    <td className="px-5 py-4 text-right">
                      {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                        <button
                          onClick={() => handleDelete(trx.id)}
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

      <AddTransactionModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
