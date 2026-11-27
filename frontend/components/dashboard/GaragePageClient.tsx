'use client';

import { apiFetch, fetchGarageStats } from '@/src/lib/api';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddRepairModal from '@/components/dashboard/AddRepairModal';
import { useState, useEffect } from 'react';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2, Receipt } from 'lucide-react';
import Link from 'next/link';
import type { GarageSiteId } from '@/src/lib/sites';
import { SITES, siteLabel } from '@/src/lib/sites';
import { useLocale } from '@/src/lib/localeContext';

interface Repair {
  id: number;
  reference: string;
  vehicle: string;
  client: string;
  technician: string;
  status: string;
  cost: number;
  client_phone?: string;
  garage_site?: GarageSiteId;
}

const STATUSES = ['En attente', 'En cours', 'Prêt', 'Livré'];

type Props = {
  garageSite: GarageSiteId;
};

export default function GaragePageClient({ garageSite }: Props) {
  const { hasRole } = useAuth();
  const { locale } = useLocale();
  const siteMeta = SITES[garageSite];
  const [repairs, setRepairs] = useState<Repair[]>([]);
  const [garageStats, setGarageStats] = useState({ repairsEnCours: 0, technicians: 0, ready: 0 });
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadRepairs = () => {
    apiFetch(`repairs?garage_site=${garageSite}`)
      .then((res) => res.json())
      .then((data) => {
        setRepairs(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    setIsLoading(true);
    loadRepairs();
    fetchGarageStats(garageSite)
      .then(setGarageStats)
      .catch((err) => console.error(err));

    const handleRepairAdded = (newRepair: Repair) => {
      if (newRepair.garage_site === garageSite || !newRepair.garage_site) {
        setRepairs((prev) => [newRepair, ...prev]);
      }
    };

    socket.on('repair:added', handleRepairAdded);
    return () => {
      socket.off('repair:added', handleRepairAdded);
    };
  }, [garageSite]);

  const changeStatus = async (item: Repair, status: string) => {
    setRepairs((prev) => prev.map((row) => (row.id === item.id ? { ...row, status } : row)));
    const res = await apiFetch(`repairs/${item.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...item, status }),
    });
    if (!res.ok) loadRepairs();
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cet ordre de réparation ?')) return;
    try {
      const res = await apiFetch(`repairs/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setRepairs((prev) => prev.filter((r) => r.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <DashboardShell
      active="garage"
      title={siteMeta.fullLabel[locale]}
      subtitle={`${siteMeta.address[locale]} — Suivi des opérations et réparations`}
    >
      <div className="space-y-6">
        <div className="flex flex-wrap justify-end gap-3">
          <Link href={`/depenses?site=${garageSite}`} className="btn-outline rounded-full">
            <Receipt size={16} />
            Dépenses journalières
          </Link>
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouvelle réception
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard title="Réparations en cours" value={String(garageStats.repairsEnCours)} accent="orange" subtitle={siteLabel(garageSite, locale, true)} />
          <StatCard title="Employés disponibles" value={String(garageStats.technicians)} accent="green" subtitle="Prêts à intervenir" />
          <StatCard title="Validation client" value={String(garageStats.ready)} accent="blue" subtitle="Prêts à livrer" />
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">Ordres de travail — {siteLabel(garageSite, locale, true)}</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="table-head text-brand-muted">
                <tr>
                  <th className="px-5 py-4">OT</th>
                  <th className="px-5 py-4">Véhicule</th>
                  <th className="px-5 py-4">Client</th>
                  <th className="px-5 py-4">Employé</th>
                  <th className="px-5 py-4">Statut</th>
                  <th className="px-5 py-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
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
                      <td className="px-5 py-4 font-medium text-brand-heading">{item.reference}</td>
                      <td className="px-5 py-4 text-brand-muted">{item.vehicle}</td>
                      <td className="px-5 py-4 text-brand-muted">{item.client}</td>
                      <td className="px-5 py-4 text-brand-muted">{item.technician}</td>
                      <td className="px-5 py-4">
                        <select value={item.status} onChange={(e) => changeStatus(item, e.target.value)} className="modal-input py-1.5 text-xs">
                          {!STATUSES.includes(item.status) && <option value={item.status}>{item.status}</option>}
                          {STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                        </select>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {item.client_phone && (
                          <a
                            href={`https://wa.me/${item.client_phone.replace(/\D/g, '')}?text=${encodeURIComponent(`Bonjour ${item.client}, votre véhicule ${item.vehicle} (${item.reference}) est ${item.status.toLowerCase()} chez AUTO RECHANGE.`)}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mr-2 inline-flex rounded-full bg-[#25D366] px-2.5 py-1 text-xs font-semibold text-white"
                          >
                            WhatsApp
                          </a>
                        )}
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
        garageSite={garageSite}
        onSuccess={() => {
          loadRepairs();
        }}
      />
    </DashboardShell>
  );
}
