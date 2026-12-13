'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Eye, Edit2, Trash2 } from 'lucide-react';
import BrandLogo from '@/components/ui/BrandLogo';
import StatusBadge from '@/components/ui/StatusBadge';
import type { Vehicle } from '@/types';
import { apiFetch, fetchShowroomVehicles } from '@/src/lib/api';
import { isShowroomVehicle, matchesVehicleFilters, type VehicleFilters } from '@/src/lib/vehicleFilters';
import { socket, useAuth } from '@/src/lib/authContext';
import { useToast } from '@/components/ui/Toast';

type Props = {
  initialPage?: number;
  pageSize?: number;
  filters?: VehicleFilters;
  onEdit?: (vehicle: Vehicle) => void;
};

function mapStatus(s?: string) {
  if (s === 'reserve') return 'reserve' as const;
  if (s === 'vendu' || s === 'sold') return 'vendu' as const;
  return 'disponible' as const;
}

export default function ShowroomTable({
  initialPage = 1,
  pageSize = 10,
  filters,
  onEdit,
}: Props) {
  const router = useRouter();
  const { hasRole } = useAuth();
  const { success, error } = useToast();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [page, setPage] = useState(initialPage);
  const [loading, setLoading] = useState(false);

  const loadVehicles = () => {
    let mounted = true;
    setLoading(true);
    fetchShowroomVehicles()
      .then((data) => {
        if (mounted) setVehicles(data);
      })
      .catch(() => error('Impossible de charger les véhicules'))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  };

  useEffect(() => {
    const cleanup = loadVehicles();

    const handleVehicleAdded = (newVehicle: Vehicle) => {
      if (!isShowroomVehicle(newVehicle)) return;
      setVehicles((prev) => [newVehicle, ...prev]);
    };

    const handleVehicleUpdated = (updated: Vehicle) => {
      setVehicles((prev) => {
        if (!isShowroomVehicle(updated)) return prev.filter((v) => v.id !== updated.id);
        return prev.some((v) => v.id === updated.id)
          ? prev.map((v) => (v.id === updated.id ? updated : v))
          : [updated, ...prev];
      });
    };

    socket.on('vehicle:added', handleVehicleAdded);
    socket.on('vehicle:updated', handleVehicleUpdated);

    return () => {
      cleanup();
      socket.off('vehicle:added', handleVehicleAdded);
      socket.off('vehicle:updated', handleVehicleUpdated);
    };
  }, []);

  useEffect(() => {
    setPage(1);
  }, [filters]);

  const filtered = useMemo(() => {
    if (!filters) return vehicles;
    return vehicles.filter((v) => matchesVehicleFilters(v, filters));
  }, [vehicles, filters]);

  const total = filtered.length;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));

  const visible = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, page, pageSize]);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="table-head">
            <tr>
              <th className="table-th">Véhicule</th>
              <th className="table-th">Année</th>
              <th className="table-th">Kilométrage</th>
              <th className="table-th">Prix d&apos;achat</th>
              <th className="table-th">Prix de vente</th>
              <th className="table-th">Statut</th>
              <th className="table-th">Site</th>
              <th className="table-th">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-brand-muted">
                  Chargement...
                </td>
              </tr>
            ) : visible.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-10 text-center text-brand-muted">
                  Aucun véhicule trouvé
                </td>
              </tr>
            ) : (
              visible.map((vehicle) => {
                const sale = vehicle.salePrice ? Number(vehicle.salePrice) : null;
                const purchase = vehicle.purchasePrice
                  ? Number(vehicle.purchasePrice)
                  : sale
                    ? Math.round(sale * 0.85)
                    : null;
                return (
                  <tr key={vehicle.id} className="table-row-hover">
                    <td className="table-td">
                      <div className="flex items-center gap-3">
                        {vehicle.coverImage ? (
                          <img
                            src={vehicle.coverImage}
                            alt={`${vehicle.brand} ${vehicle.model}`}
                            className="h-10 w-14 rounded-md border border-brand-border object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-14 shrink-0 items-center justify-center rounded-md bg-[var(--table-head)] text-[10px] font-bold text-brand-muted">
                            IMG
                          </div>
                        )}
                        <div>
                          <p className="flex items-center gap-2 font-semibold">
                            <BrandLogo name={vehicle.brand} size={16} />
                            {vehicle.brand} {vehicle.model}
                          </p>
                          <p className="text-xs text-brand-muted">VIN {vehicle.vin}</p>
                        </div>
                      </div>
                    </td>
                    <td className="table-td">{vehicle.year ?? '—'}</td>
                    <td className="table-td">
                      {vehicle.mileage != null ? `${Number(vehicle.mileage).toLocaleString('fr-FR')} km` : '—'}
                    </td>
                    <td className="table-td">{purchase ? `${purchase.toLocaleString('fr-FR')} $` : '—'}</td>
                    <td className="table-td font-semibold text-brand-red">
                      {sale ? `${sale.toLocaleString('fr-FR')} $` : '—'}
                    </td>
                    <td className="table-td">
                      <StatusBadge status={mapStatus(vehicle.status)} />
                    </td>
                    <td className="table-td text-brand-muted">Showroom</td>
                    <td className="table-td">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => router.push(`/showroom/${vehicle.id}`)}
                          className="rounded-lg p-1.5 text-brand-muted transition hover:bg-[var(--hover-subtle)]"
                          title="Voir le détail"
                        >
                          <Eye size={16} />
                        </button>
                        {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEdit?.(vehicle)}
                              className="rounded-lg p-1.5 text-brand-muted transition hover:bg-[var(--hover-subtle)]"
                              title="Modifier"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                if (!confirm('Voulez-vous vraiment supprimer ce véhicule ?')) return;
                                try {
                                  const res = await apiFetch(`vehicles/${vehicle.id}`, { method: 'DELETE' });
                                  if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
                                  setVehicles((prev) => prev.filter((v) => v.id !== vehicle.id));
                                  success('Véhicule supprimé avec succès');
                                } catch (err) {
                                  error(
                                    'Erreur lors de la suppression: ' +
                                      (err instanceof Error ? err.message : String(err))
                                  );
                                }
                              }}
                              className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-500/10 dark:hover:bg-red-500/10"
                              title="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex flex-col items-center justify-between gap-4 border-t border-brand-border px-4 py-4 sm:flex-row">
        <p className="text-sm text-brand-muted">
          Affichage {total === 0 ? 0 : (page - 1) * pageSize + 1} – {Math.min(page * pageSize, total)} sur {total}
        </p>
        <div className="flex items-center gap-1">
          {Array.from({ length: Math.min(pageCount, 4) }).map((_, idx) => {
            const p = idx + 1;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPage(p)}
                className={`flex h-9 w-9 items-center justify-center rounded-lg text-sm font-semibold transition ${
                  p === page ? 'bg-brand-red text-white' : 'text-brand-muted hover:bg-[var(--hover-subtle)]'
                }`}
              >
                {p}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
