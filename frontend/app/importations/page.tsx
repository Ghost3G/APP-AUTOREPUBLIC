'use client';
import { apiUrl } from '@/src/lib/api';

import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddImportModal from '@/components/dashboard/AddImportModal';
import { useState, useEffect } from 'react';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Import {
  id: number;
  reference: string;
  origin: string;
  quantity: number;
  status: string;
  expectedAt: string;
}

export default function ImportsPage() {
  const { hasRole } = useAuth();
  const [imports, setImports] = useState<Import[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadImports = () => {
    fetch(apiUrl('imports'))
      .then(res => res.json())
      .then(data => {
        setImports(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadImports();

    const handleImportAdded = (newImport: Import) => {
      setImports(prev => [newImport, ...prev]);
    };

    socket.on('import:added', handleImportAdded);

    return () => {
      socket.off('import:added', handleImportAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cette importation ?')) return;
    try {
      const res = await fetch(apiUrl(`imports/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setImports(prev => prev.filter(imp => imp.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <DashboardShell active="importations">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Ajouter une importation
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="En transit" value="11" accent="orange" subtitle="Véhicules" />
          <StatCard title="Douane" value="4" accent="blue" subtitle="En attente" />
          <StatCard title="Arrivées" value="7" accent="green" subtitle="Cette semaine" />
          <StatCard title="Coût total" value="36,800 $" accent="red" subtitle="Transport + port" />
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">Véhicules importés</h2>
          </div>
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Référence</th>
                <th className="px-5 py-4">Véhicule</th>
                <th className="px-5 py-4">Arrivée</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des importations...
                  </td>
                </tr>
              ) : imports.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                    Aucune importation en cours
                  </td>
                </tr>
              ) : (
                imports.map((item) => (
                  <tr key={item.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{item.reference}</td>
                    <td className="px-5 py-4 text-brand-muted">{item.origin} ({item.quantity} véhicules)</td>
                    <td className="px-5 py-4 text-brand-muted">{item.expectedAt}</td>
                    <td className="px-5 py-4 text-sky-600 font-semibold">{item.status}</td>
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
        </section>
      </div>

      <AddImportModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
