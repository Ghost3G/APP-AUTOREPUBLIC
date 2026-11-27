'use client';

import DashboardShell from '@/components/dashboard/Shell';
import ShowroomTable from '@/components/dashboard/ShowroomTable';
import AddVehicleModal from '@/components/dashboard/AddVehicleModal';
import { useMemo, useState, useEffect } from 'react';
import { apiFetch, fetchShowroomStats } from '@/src/lib/api';
import { defaultVehicleFilters, isShowroomVehicle, type VehicleFilters } from '@/src/lib/vehicleFilters';
import { useToast } from '@/components/ui/Toast';
import type { Vehicle } from '@/types';
import { Download, Plus, SlidersHorizontal, Search, Car, CheckCircle2, Clock, CircleDollarSign, Receipt } from 'lucide-react';
import Link from 'next/link';

const statIcons = [Car, CheckCircle2, Clock, CircleDollarSign];

const statLabels = ['Total véhicules', 'Disponibles', 'Réservés', 'Vendus'];

export default function ShowroomPage() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | null>(null);
  const [draftFilters, setDraftFilters] = useState<VehicleFilters>(defaultVehicleFilters);
  const [filters, setFilters] = useState<VehicleFilters>(defaultVehicleFilters);
  const [stats, setStats] = useState({ total: 0, disponible: 0, reserve: 0, vendu: 0 });
  const { success, error } = useToast();

  useEffect(() => {
    fetchShowroomStats()
      .then(setStats)
      .catch((err) => console.error(err));
  }, []);

  const showroomStatCards = useMemo(
    () => [
      { label: statLabels[0], value: String(stats.total), bg: 'bg-blue-50 dark:bg-blue-500/15', color: 'text-blue-600' },
      { label: statLabels[1], value: String(stats.disponible), bg: 'bg-emerald-50 dark:bg-emerald-500/15', color: 'text-emerald-600' },
      { label: statLabels[2], value: String(stats.reserve), bg: 'bg-orange-50 dark:bg-orange-500/15', color: 'text-orange-600' },
      { label: statLabels[3], value: String(stats.vendu), bg: 'bg-violet-50 dark:bg-violet-500/15', color: 'text-violet-600' },
    ],
    [stats]
  );

  const handleExport = async () => {
    try {
      const res = await apiFetch('vehicles');
      const data = (await res.json()).filter(isShowroomVehicle);
      const csv = [
        ['ID', 'Marque', 'Modèle', 'Année', 'Kilométrage', 'VIN', 'Prix Achat', 'Prix Vente', 'Statut'].join(','),
        ...data.map((v: Vehicle) =>
          [v.id, v.brand, v.model, v.year, v.mileage, v.vin, v.purchasePrice, v.salePrice, v.status].join(',')
        ),
      ].join('\n');

      const blob = new Blob([csv], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `export-vehicules-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      success('Exportation réussie');
    } catch {
      error("Erreur lors de l'exportation");
    }
  };

  const updateDraft = (patch: Partial<VehicleFilters>) => {
    setDraftFilters((prev) => ({ ...prev, ...patch }));
  };

  const applyFilters = () => {
    setFilters({ ...draftFilters });
    success('Filtres appliqués');
  };

  const resetFilters = () => {
    setDraftFilters(defaultVehicleFilters);
    setFilters(defaultVehicleFilters);
    success('Filtres réinitialisés');
  };

  const tableSearch = useMemo(
    () => ({ ...filters, search: draftFilters.search || filters.search }),
    [filters, draftFilters.search]
  );

  return (
    <DashboardShell
      active="showroom"
      breadcrumbs={[
        { label: 'Accueil', href: '/dashboard' },
        { label: 'Showroom', href: '/showroom' },
        { label: 'Véhicules' },
      ]}
    >
      <div className="mb-6 flex flex-wrap items-center justify-end gap-3">
        <Link href="/depenses?site=showroom" className="btn-outline">
          <Receipt size={16} />
          Dépenses journalières
        </Link>
        <button type="button" onClick={handleExport} className="btn-outline">
          <Download size={16} />
          Exporter
        </button>
        <button type="button" onClick={() => { setEditVehicle(null); setIsModalOpen(true); }} className="btn-primary">
          <Plus size={16} />
          Ajouter un véhicule
        </button>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1fr_300px]">
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {showroomStatCards.map((stat, i) => {
              const Icon = statIcons[i] ?? Car;
              return (
                <div key={stat.label} className="card-white flex items-center justify-between p-5">
                  <div>
                    <p className="text-3xl font-bold text-brand-heading">{stat.value}</p>
                    <p className="mt-1 text-sm text-brand-muted">{stat.label}</p>
                  </div>
                  <div className={`flex h-11 w-11 items-center justify-center rounded-full ${stat.bg}`}>
                    <Icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="card-white overflow-hidden p-0">
            <div className="border-b border-brand-border px-5 py-4">
              <div className="relative max-w-md">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-brand-muted" />
                <input
                  type="search"
                  value={draftFilters.search}
                  onChange={(e) => {
                    const search = e.target.value;
                    updateDraft({ search });
                    setFilters((prev) => ({ ...prev, search }));
                  }}
                  placeholder="Rechercher un véhicule..."
                  className="input-field py-2.5 pl-10"
                />
              </div>
            </div>
            <div className="px-2 pb-2">
              <ShowroomTable
                filters={tableSearch}
                onEdit={(vehicle) => {
                  setEditVehicle(vehicle);
                  setIsModalOpen(true);
                }}
              />
            </div>
          </div>
        </div>

        <aside className="card-white h-fit p-5">
          <div className="mb-5 flex items-center gap-2">
            <SlidersHorizontal size={18} className="text-brand-red" />
            <h2 className="font-bold text-brand-heading">Filtres</h2>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-muted">Recherche</label>
              <input
                type="text"
                value={draftFilters.brand}
                onChange={(e) => updateDraft({ brand: e.target.value })}
                placeholder="Marque..."
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-muted">Modèle</label>
              <input
                type="text"
                value={draftFilters.model}
                onChange={(e) => updateDraft({ model: e.target.value })}
                placeholder="Modèle..."
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-muted">Statut</label>
              <select
                value={draftFilters.status}
                onChange={(e) => updateDraft({ status: e.target.value })}
                className="input-field"
              >
                <option>Tous</option>
                <option value="disponible">Disponible</option>
                <option value="reserve">Réservé</option>
                <option value="vendu">Vendu</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-muted">Année</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={draftFilters.yearMin}
                  onChange={(e) => updateDraft({ yearMin: e.target.value })}
                  placeholder="De"
                  className="input-field"
                />
                <input
                  type="number"
                  value={draftFilters.yearMax}
                  onChange={(e) => updateDraft({ yearMax: e.target.value })}
                  placeholder="À"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-muted">Prix de vente</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={draftFilters.priceMin}
                  onChange={(e) => updateDraft({ priceMin: e.target.value })}
                  placeholder="Min $"
                  className="input-field"
                />
                <input
                  type="number"
                  value={draftFilters.priceMax}
                  onChange={(e) => updateDraft({ priceMax: e.target.value })}
                  placeholder="Max $"
                  className="input-field"
                />
              </div>
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-medium text-brand-muted">Kilométrage</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={draftFilters.mileageMin}
                  onChange={(e) => updateDraft({ mileageMin: e.target.value })}
                  placeholder="Min km"
                  className="input-field"
                />
                <input
                  type="number"
                  value={draftFilters.mileageMax}
                  onChange={(e) => updateDraft({ mileageMax: e.target.value })}
                  placeholder="Max km"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <button type="button" onClick={applyFilters} className="btn-primary mt-5 w-full">
            Appliquer les filtres
          </button>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-2 w-full py-2 text-sm font-medium text-brand-muted transition hover:text-brand-heading"
          >
            Réinitialiser
          </button>
        </aside>
      </div>

      <AddVehicleModal
        isOpen={isModalOpen}
        vehicle={editVehicle}
        onClose={() => {
          setIsModalOpen(false);
          setEditVehicle(null);
        }}
        onSuccess={() => {
          success(editVehicle ? 'Véhicule modifié avec succès !' : 'Véhicule ajouté avec succès !');
          setEditVehicle(null);
        }}
      />
    </DashboardShell>
  );
}
