'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddSaleModal from '@/components/dashboard/AddSaleModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Sale {
  id: number;
  reference: string;
  vehicle: string;
  client: string;
  amount: number;
  date: string;
  status: string;
}

export default function VentesPage() {
  const { hasRole } = useAuth();
  const [sales, setSales] = useState<Sale[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadSales = () => {
    fetch(apiUrl('sales'))
      .then(res => res.json())
      .then(data => {
        setSales(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadSales();

    const handleSaleAdded = (newSale: Sale) => {
      setSales(prev => {
        const exists = prev.find(s => s.id === newSale.id);
        if (exists) return prev;
        return [newSale, ...prev];
      });
    };

    socket.on('sale:added', handleSaleAdded);

    return () => {
      socket.off('sale:added', handleSaleAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cette vente ?')) return;
    try {
      const res = await fetch(apiUrl(`sales/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setSales(prev => prev.filter(s => s.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // KPIs
  const totalSales = sales.length;
  const revenue = sales.filter(s => s.status === 'Conclue').reduce((sum, s) => sum + s.amount, 0);
  const pendingCount = sales.filter(s => s.status === 'En attente de paiement').length;

  return (
    <DashboardShell
      active="showroom"
      breadcrumbs={[
        { label: 'Accueil', href: '/dashboard' },
        { label: 'Showroom', href: '/showroom' },
        { label: 'Ventes' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouvelle vente
          </button>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title="Revenus (Conclues)" value={`${revenue.toLocaleString('fr-FR')} $`} accent="green" subtitle="Chiffre d'affaires" />
          <StatCard title="Ventes Totales" value={totalSales.toString()} accent="blue" subtitle="Véhicules vendus" />
          <StatCard title="En attente" value={pendingCount.toString()} accent="orange" subtitle="Paiement en cours" />
        </div>

        <div className="card-surface overflow-hidden">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Référence</th>
                <th className="px-5 py-4">Véhicule</th>
                <th className="px-5 py-4">Client</th>
                <th className="px-5 py-4">Date</th>
                <th className="px-5 py-4">Montant</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des ventes...
                  </td>
                </tr>
              ) : sales.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-brand-muted">
                    Aucune vente enregistrée.
                  </td>
                </tr>
              ) : (
                sales.map((sale) => (
                  <tr key={sale.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{sale.reference}</td>
                    <td className="px-5 py-4 font-medium">{sale.vehicle}</td>
                    <td className="px-5 py-4 text-brand-muted">{sale.client}</td>
                    <td className="px-5 py-4 text-brand-muted">{sale.date}</td>
                    <td className="px-5 py-4 font-semibold text-green-600">{sale.amount.toLocaleString('fr-FR')} $</td>
                    <td className="px-5 py-4">
                      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                        sale.status === 'Conclue' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' :
                        sale.status === 'En attente de paiement' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' :
                        'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                      }`}>
                        {sale.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {hasRole(['ADMIN', 'SUPER_ADMIN', 'RESPONSABLE_SHOWROOM']) && (
                        <button
                          onClick={() => handleDelete(sale.id)}
                          className="rounded-lg p-2 text-red-500 hover:bg-red-500/10 transition"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <AddSaleModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
