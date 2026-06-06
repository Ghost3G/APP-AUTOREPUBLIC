'use client';
import { apiUrl } from '@/src/lib/api';

import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddPartModal from '@/components/dashboard/AddPartModal';
import { useState, useEffect } from 'react';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Part {
  id: number;
  reference: string;
  name: string;
  category: string;
  stock: number;
  price: number;
}

export default function StockPage() {
  const { hasRole } = useAuth();
  const [parts, setParts] = useState<Part[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadParts = () => {
    fetch(apiUrl('parts'))
      .then(res => res.json())
      .then(data => {
        setParts(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadParts();

    const handlePartAdded = (newPart: Part) => {
      setParts(prev => [newPart, ...prev]);
    };

    socket.on('part:added', handlePartAdded);

    return () => {
      socket.off('part:added', handlePartAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer cette pièce ?')) return;
    try {
      const res = await fetch(apiUrl(`parts/${id}`), { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setParts(prev => prev.filter(p => p.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  return (
    <DashboardShell active="stock">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Ajouter une pièce
          </button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard title="Total pièces" value="1 280" accent="blue" subtitle="Catalogue" />
          <StatCard title="Stock faible" value="18" accent="orange" subtitle="À réapprovisionner" />
          <StatCard title="Valeur stock" value="84,200 $" accent="green" subtitle="Inventaire" />
          <StatCard title="Entrées aujourd'hui" value="24" accent="red" subtitle="Nouvelles" />
        </div>

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">Pièces détachées</h2>
          </div>
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">Référence</th>
                <th className="px-5 py-4">Nom</th>
                <th className="px-5 py-4">Catégorie</th>
                <th className="px-5 py-4">Stock</th>
                <th className="px-5 py-4">Prix vente</th>
                <th className="px-5 py-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-brand-muted">
                    Chargement des pièces...
                  </td>
                </tr>
              ) : parts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-8 text-center text-brand-muted">
                    Aucune pièce en stock
                  </td>
                </tr>
              ) : (
                parts.map((part) => (
                  <tr key={part.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium text-brand-heading">{part.reference}</td>
                    <td className="px-5 py-4 text-brand-muted">{part.name}</td>
                    <td className="px-5 py-4 text-brand-muted">{part.category}</td>
                    <td className={`px-5 py-4 font-semibold ${part.stock <= 10 ? 'text-brand-red' : 'text-brand-muted'}`}>{part.stock}</td>
                    <td className="px-5 py-4 font-semibold text-brand-heading">{part.price.toLocaleString('fr-FR')} $</td>
                    <td className="px-5 py-4 text-right">
                      {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                        <button
                          onClick={() => handleDelete(part.id)}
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
      <AddPartModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
