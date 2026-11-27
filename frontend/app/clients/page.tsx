'use client';
import { apiFetch } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import SectionHeader from '@/components/ui/SectionHeader';
import StatCard from '@/components/ui/StatCard';
import AddClientModal from '@/components/dashboard/AddClientModal';
import Attachments from '@/components/ui/Attachments';
import { useUi } from '@/src/lib/i18n/ui';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Client {
  id: number;
  name: string;
  phone: string;
  email: string;
  status: string;
  lastActivity: string;
}

export default function ClientsPage() {
  const { hasRole } = useAuth();
  const ui = useUi();
  const [clients, setClients] = useState<Client[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [dossier, setDossier] = useState<{ client: Client; repairs: { id: number; reference: string; vehicle: string; status: string }[]; invoices: { id: number; reference: string; amount: number; status: string }[] } | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadClients = () => {
    apiFetch('clients')
      .then(res => res.json())
      .then(data => {
        setClients(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadClients();

    const handleClientAdded = (newClient: Client) => {
      setClients(prev => [newClient, ...prev]);
    };

    socket.on('client:added', handleClientAdded);

    return () => {
      socket.off('client:added', handleClientAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer ce client ?')) return;
    try {
      const res = await apiFetch(`clients/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setClients(prev => prev.filter(c => c.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const totalClients = clients.length;
  const vipClients = clients.filter(c => c.status === 'VIP').length;
  const activeClients = clients.filter(c => c.status === 'Actif').length;

  return (
    <DashboardShell active="clients">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouveau client
          </button>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title="Total clients" value={totalClients.toString()} accent="blue" subtitle="Enregistrés" />
          <StatCard title="Clients VIP" value={vipClients.toString()} accent="red" subtitle="Premium" />
          <StatCard title="Clients Actifs" value={activeClients.toString()} accent="green" subtitle="Réguliers" />
        </div>

        <div className="card-white overflow-hidden">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Client</th>
                <th className="px-5 py-4">Téléphone</th>
                <th className="px-5 py-4">Email</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4">Dernière activité</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des clients...
                  </td>
                </tr>
              ) : clients.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
                    Aucun client enregistré
                  </td>
                </tr>
              ) : (
                clients.map((client) => (
                  <tr key={client.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{client.name}</td>
                    <td className="px-5 py-4 text-brand-muted">{client.phone || '-'}</td>
                    <td className="px-5 py-4 text-brand-muted">{client.email || '-'}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${
                        client.status === 'VIP' ? 'bg-purple-100 text-purple-700 dark:bg-purple-500/15 dark:text-purple-400' :
                        client.status === 'Actif' ? 'bg-emerald-100 text-emerald-700' :
                        client.status === 'Prospect' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400' :
                        'bg-[var(--table-head)] text-brand-muted'
                      }`}>
                        {client.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-brand-muted">{client.lastActivity}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => apiFetch(`clients/${client.id}/dossier`).then((res) => res.json()).then(setDossier).catch(() => alert('Dossier indisponible'))}
                        className="mr-2 rounded-full border border-brand-border px-3 py-1 text-xs font-semibold text-brand-heading"
                      >
                        Fiche
                      </button>
                      {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                        <button
                          onClick={() => handleDelete(client.id)}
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
      </div>

      {dossier && (
        <div className="card-white space-y-4 p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold text-brand-heading">Fiche — {dossier.client.name}</h2>
            <button onClick={() => setDossier(null)} className="text-sm text-brand-muted">Fermer</button>
          </div>
          <p className="text-sm text-brand-muted">{dossier.client.phone || 'Sans téléphone'} · {dossier.client.email || 'Sans email'}</p>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-muted">Passages atelier</p>
              {dossier.repairs.length === 0 ? <p className="text-sm text-brand-muted">{ui.noVisit}</p> : dossier.repairs.map((row) => (
                <p key={row.id} className="text-sm text-brand-heading">{row.reference} · {row.vehicle} · {row.status}</p>
              ))}
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-brand-muted">Factures</p>
              {dossier.invoices.length === 0 ? <p className="text-sm text-brand-muted">{ui.noInvoiceForClient}</p> : dossier.invoices.map((row) => (
                <p key={row.id} className="text-sm text-brand-heading">{row.reference} · {row.amount} · {row.status}</p>
              ))}
            </div>
          </div>
          <Attachments entity="client" entityId={dossier.client.id} />
        </div>
      )}

      <AddClientModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
