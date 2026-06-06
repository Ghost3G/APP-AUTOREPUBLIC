'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddTechnicianModal from '@/components/dashboard/AddTechnicianModal';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Technician {
  id: number;
  name: string;
  skills: string;
  workload: number;
  status: string;
}

export default function TechniciensPage() {
  const { hasRole } = useAuth();
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadTechnicians = () => {
    fetch(apiUrl('technicians'))
      .then(res => res.json())
      .then(data => {
        setTechnicians(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadTechnicians();

    const handleTechnicianAdded = (newTech: Technician) => {
      setTechnicians(prev => {
        const exists = prev.find(t => t.id === newTech.id);
        if (exists) return prev;
        return [...prev, newTech].sort((a, b) => a.name.localeCompare(b.name));
      });
    };

    socket.on('technician:added', handleTechnicianAdded);

    return () => {
      socket.off('technician:added', handleTechnicianAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment retirer ce technicien ?')) return;
    try {
      const res = await fetch(apiUrl(`technicians/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setTechnicians(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  // KPIs
  const totalActive = technicians.length;
  const availableCount = technicians.filter(t => t.status === 'Disponible').length;
  const inDiagCount = technicians.filter(t => t.status === 'En diagnostic').length;
  const occupiedCount = technicians.filter(t => t.status === 'Occupé').length;

  return (
    <DashboardShell active="techniciens">
      <div className="space-y-6">
        {hasRole(['ADMIN', 'SUPER_ADMIN', 'RESPONSABLE_GARAGE']) && (
          <div className="flex justify-end">
            <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
              Ajouter un profil
            </button>
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title="Effectif total" value={totalActive.toString()} accent="green" subtitle="Membres de l'équipe" />
          <StatCard title="Ordres en cours" value={(inDiagCount + occupiedCount).toString()} accent="orange" subtitle={`${inDiagCount} en diagnostic`} />
          <StatCard title="Disponibles" value={availableCount.toString()} accent="blue" subtitle="Prêts à intervenir" />
        </div>

        <div className="card-surface overflow-hidden">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Nom complet</th>
                <th className="px-5 py-4">Compétences</th>
                <th className="px-5 py-4">Charge de travail</th>
                <th className="px-5 py-4">Statut</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                    Chargement de l'équipe...
                  </td>
                </tr>
              ) : technicians.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                    Aucun technicien dans la base de données.
                  </td>
                </tr>
              ) : (
                technicians.map((tech) => (
                  <tr key={tech.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{tech.name}</td>
                    <td className="px-5 py-4 text-brand-muted">{tech.skills}</td>
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="h-2 w-full max-w-[120px] rounded-full bg-[var(--table-head)]">
                          <div 
                            className={`h-2 rounded-full ${
                              tech.workload < 50 ? 'bg-green-500' :
                              tech.workload < 80 ? 'bg-orange-500' : 'bg-red-500'
                            }`}
                            style={{ width: `${tech.workload}%` }}
                          />
                        </div>
                        <span className="text-xs text-brand-muted">{tech.workload}%</span>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                        tech.status === 'Disponible' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' :
                        tech.status === 'En diagnostic' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' :
                        tech.status === 'Occupé' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400' :
                        'bg-[var(--table-head)] text-brand-muted'
                      }`}>
                        {tech.status}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      {hasRole(['ADMIN', 'SUPER_ADMIN', 'RESPONSABLE_GARAGE']) && (
                        <button
                          onClick={() => handleDelete(tech.id)}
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

      <AddTechnicianModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
