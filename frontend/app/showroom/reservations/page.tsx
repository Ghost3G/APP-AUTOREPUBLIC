'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddReservationModal from '@/components/dashboard/AddReservationModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Reservation {
  id: number;
  reference: string;
  vehicle: string;
  client: string;
  amount_paid: number;
  total_price: number;
  date: string;
  status: string;
}

export default function ReservationsPage() {
  const { hasRole } = useAuth();
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadReservations = () => {
    fetch(apiUrl('reservations'))
      .then(res => res.json())
      .then(data => {
        setReservations(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadReservations();

    const handleResAdded = (newRes: Reservation) => {
      setReservations(prev => {
        const exists = prev.find(r => r.id === newRes.id);
        if (exists) return prev;
        return [newRes, ...prev];
      });
    };

    socket.on('reservation:added', handleResAdded);

    return () => {
      socket.off('reservation:added', handleResAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment annuler cette réservation ?')) return;
    try {
      const res = await fetch(apiUrl(`reservations/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setReservations(prev => prev.filter(r => r.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // KPIs
  const activeCount = reservations.filter(r => r.status === 'Active').length;
  const convertedCount = reservations.filter(r => r.status === 'Convertie en Vente').length;
  const totalAcomptes = reservations.filter(r => r.status === 'Active').reduce((sum, r) => sum + r.amount_paid, 0);

  return (
    <DashboardShell
      active="showroom"
      breadcrumbs={[
        { label: 'Accueil', href: '/dashboard' },
        { label: 'Showroom', href: '/showroom' },
        { label: 'Réservations' },
      ]}
    >
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouvelle réservation
          </button>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title="Acomptes collectés" value={`${totalAcomptes.toLocaleString('fr-FR')} $`} accent="blue" subtitle="Sur les résas actives" />
          <StatCard title="Réservations Actives" value={activeCount.toString()} accent="orange" subtitle="Véhicules bloqués" />
          <StatCard title="Converties" value={convertedCount.toString()} accent="green" subtitle="Devenues des ventes" />
        </div>

        <div className="card-surface overflow-hidden">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Référence</th>
                <th className="px-5 py-4">Véhicule</th>
                <th className="px-5 py-4">Client</th>
                <th className="px-5 py-4">Acompte</th>
                <th className="px-5 py-4">Prix Total</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des réservations...
                  </td>
                </tr>
              ) : reservations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-brand-muted">
                    Aucune réservation enregistrée.
                  </td>
                </tr>
              ) : (
                reservations.map((res) => (
                  <tr key={res.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{res.reference}</td>
                    <td className="px-5 py-4 font-medium">{res.vehicle}</td>
                    <td className="px-5 py-4 text-brand-muted">{res.client}</td>
                    <td className="px-5 py-4 font-semibold text-blue-600">{res.amount_paid.toLocaleString('fr-FR')} $</td>
                    <td className="px-5 py-4 font-semibold text-brand-heading">{res.total_price.toLocaleString('fr-FR')} $</td>
                    <td className="px-5 py-4">
                      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                        res.status === 'Active' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' :
                        res.status === 'Convertie en Vente' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' :
                        'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                      }`}>
                        {res.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {hasRole(['ADMIN', 'SUPER_ADMIN', 'RESPONSABLE_SHOWROOM']) && (
                        <button
                          onClick={() => handleDelete(res.id)}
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

      <AddReservationModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
