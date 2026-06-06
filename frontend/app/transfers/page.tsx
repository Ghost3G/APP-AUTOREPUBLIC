'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddTransferModal from '@/components/dashboard/AddTransferModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Transfer {
  id: number;
  reference: string;
  vehicle: string;
  origin: string;
  destination: string;
  status: string;
}

export default function TransfersPage() {
  const { hasRole } = useAuth();
  const [transfers, setTransfers] = useState<Transfer[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadTransfers = () => {
    fetch(apiUrl('transfers'))
      .then(res => res.json())
      .then(data => {
        setTransfers(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadTransfers();

    const handleTransferAdded = (newTransfer: Transfer) => {
      setTransfers(prev => {
        const exists = prev.find(t => t.id === newTransfer.id);
        if (exists) return prev;
        return [newTransfer, ...prev];
      });
    };

    socket.on('transfer:added', handleTransferAdded);

    return () => {
      socket.off('transfer:added', handleTransferAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer ce transfert ?')) return;
    try {
      const res = await fetch(apiUrl(`transfers/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setTransfers(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // KPIs
  const inTransitCount = transfers.filter(t => t.status === 'En transit').length;
  const completedCount = transfers.filter(t => t.status === 'Terminé').length;
  const planningCount = transfers.filter(t => t.status === 'En planification').length;

  return (
    <DashboardShell active="transfers">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouveau transfert
          </button>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title="En transit" value={inTransitCount.toString()} accent="orange" subtitle="Sur la route" />
          <StatCard title="Terminés" value={completedCount.toString()} accent="green" subtitle="Arrivés à destination" />
          <StatCard title="En planification" value={planningCount.toString()} accent="blue" subtitle="Suivi logistique" />
        </div>

        <div className="card-white overflow-hidden">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Transfert</th>
                <th className="px-5 py-4">Véhicule</th>
                <th className="px-5 py-4">Trajet</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des transferts...
                  </td>
                </tr>
              ) : transfers.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                    Aucun transfert enregistré.
                  </td>
                </tr>
              ) : (
                transfers.map((trans) => (
                  <tr key={trans.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{trans.reference}</td>
                    <td className="px-5 py-4 text-brand-heading">{trans.vehicle}</td>
                    <td className="px-5 py-4 text-brand-muted">
                      {trans.origin} <span className="mx-2">→</span> {trans.destination}
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                        trans.status === 'Terminé' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' :
                        trans.status === 'En transit' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' :
                        trans.status === 'En planification' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400' :
                        'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                      }`}>
                        {trans.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {hasRole(['ADMIN', 'SUPER_ADMIN', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM']) && (
                        <button
                          onClick={() => handleDelete(trans.id)}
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

      <AddTransferModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
