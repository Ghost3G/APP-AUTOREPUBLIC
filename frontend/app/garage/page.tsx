'use client';
import { apiUrl } from '@/src/lib/api';

import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddRepairModal from '@/components/dashboard/AddRepairModal';
import { useState, useEffect } from 'react';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2, Receipt } from 'lucide-react';
import Link from 'next/link';

interface Repair {
  id: number;
  reference: string;
  vehicle: string;
  client: string;
  technician: string;
  status: string;
  cost: number;
}

export default function GaragePage() {
  const { hasRole } = useAuth();
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadRepairs = () => {
    fetch(apiUrl('repairs'))
      .then(res => res.json())
      .then(data => {
        setRepairs(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadRepairs();

    const handleRepairAdded = (newRepair: Repair) => {
      setRepairs(prev => [newRepair, ...prev]);
    };

    socket.on('repair:added', handleRepairAdded);

    return () => {
      socket.off('repair:added', handleRepairAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cet ordre de réparation ?')) return;
    try {
      const res = await fetch(apiUrl(`repairs/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setRepairs(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <DashboardShell active="garage">
      <div className="space-y-6">
        <div className="flex flex-wrap justify-end gap-3">
          <Link href="/depenses?site=garage" className="btn-outline rounded-full">
            <Receipt size={16} />
            Dépenses journalières
          </Link>
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouvelle réception
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard title="Réparations en cours" value="14" accent="orange" subtitle="8 diagnostics" />
          <StatCard title="Techniciens actifs" value="10" accent="green" subtitle="72 % d’occupation" />
          <StatCard title="Validation client" value="5" accent="blue" subtitle="Prêts à livrer" />
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">Ordres de travail</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="table-head text-brand-muted">
                <tr>
                  <th className="px-5 py-4">OT</th>
                  <th className="px-5 py-4">Véhicule</th>
                  <th className="px-5 py-4">Client</th>
                  <th className="px-5 py-4">Technicien</th>
                  <th className="px-5 py-4">Statut</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                      Chargement des réparations...
                    </td>
                  </tr>
                ) : repairs.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
                      Aucune réparation en cours
                    </td>
                  </tr>
                ) : (
                  repairs.map((item) => (
                    <tr key={item.id} className="border-b border-brand-border bg-brand-surface transition table-row-hover">
                      <td className="px-5 py-4 text-brand-heading font-medium">{item.reference}</td>
                      <td className="px-5 py-4 text-brand-muted">{item.vehicle}</td>
                      <td className="px-5 py-4 text-brand-muted">{item.client}</td>
                      <td className="px-5 py-4 text-brand-muted">{item.technician}</td>
                      <td className="px-5 py-4 text-orange-600 font-semibold">{item.status}</td>
                      <td className="px-5 py-4 text-right">
                        {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                          <button
                            onClick={() => handleDelete(item.id)}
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
          </div>
        </section>
      </div>

      <AddRepairModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          // La liste se met à jour via WebSocket
          console.log("Réparation ajoutée");
        }}
      />
    </DashboardShell>
  );
}
