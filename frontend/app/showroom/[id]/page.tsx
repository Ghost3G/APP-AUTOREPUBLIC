'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import DashboardShell from '@/components/dashboard/Shell';
import StatusBadge from '@/components/ui/StatusBadge';
import AddVehicleModal from '@/components/dashboard/AddVehicleModal';
import { apiFetch } from '@/src/lib/api';
import type { Vehicle } from '@/types';
import { ArrowLeft, Edit2 } from 'lucide-react';
import { useUi } from '@/src/lib/i18n/ui';
import { useAuth } from '@/src/lib/authContext';

function mapStatus(s?: string) {
  if (s === 'reserve') return 'reserve' as const;
  if (s === 'vendu' || s === 'sold') return 'vendu' as const;
  return 'disponible' as const;
}

export default function VehicleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { hasRole } = useAuth();
  const ui = useUi();
  const id = params?.id as string;
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiFetch(`vehicles/${id}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Véhicule introuvable');
        return res.json();
      })
      .then(setVehicle)
      .catch((err) => setError(err instanceof Error ? err.message : 'Erreur de chargement'))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <DashboardShell
      active="showroom"
      breadcrumbs={[
        { label: 'Accueil', href: '/dashboard' },
        { label: 'Showroom', href: '/showroom' },
        { label: vehicle ? `${vehicle.brand} ${vehicle.model}` : 'Détail véhicule' },
      ]}
    >
      <div className="mb-6">
        <button
          type="button"
          onClick={() => router.push('/showroom')}
          className="inline-flex items-center gap-2 text-sm font-medium text-brand-muted transition hover:text-brand-red"
        >
          <ArrowLeft size={16} />
          Retour à la liste
        </button>
      </div>

      {loading ? (
        <div className="card-white p-10 text-center text-brand-muted">{ui.loading}</div>
      ) : error || !vehicle ? (
        <div className="card-white p-10 text-center">
          <p className="text-brand-muted">{error || 'Véhicule introuvable'}</p>
          <Link href="/showroom" className="mt-4 inline-block text-sm font-semibold text-brand-red hover:underline">
            Retour au showroom
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
          <div className="card-white overflow-hidden p-0">
            {vehicle.coverImage ? (
              <img src={vehicle.coverImage} alt={`${vehicle.brand} ${vehicle.model}`} className="h-56 w-full object-cover" />
            ) : (
              <div className="flex h-56 items-center justify-center bg-[var(--table-head)] text-brand-muted">{ui.noImage}</div>
            )}
          </div>

          <div className="card-white p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-brand-heading">
                  {vehicle.brand} {vehicle.model}
                </h1>
                <p className="mt-1 text-sm text-brand-muted">VIN {vehicle.vin}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusBadge status={mapStatus(vehicle.status)} />
                {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                  <button type="button" onClick={() => setEditOpen(true)} className="btn-outline">
                    <Edit2 size={16} />
                    Modifier
                  </button>
                )}
              </div>
            </div>

            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                ['Année', vehicle.year ?? '—'],
                ['Kilométrage', vehicle.mileage != null ? `${Number(vehicle.mileage).toLocaleString('fr-FR')} km` : '—'],
                ['Prix d\'achat', vehicle.purchasePrice ? `${Number(vehicle.purchasePrice).toLocaleString('fr-FR')} $` : '—'],
                ['Prix de vente', vehicle.salePrice ? `${Number(vehicle.salePrice).toLocaleString('fr-FR')} $` : '—'],
                ['Statut', vehicle.status],
                ['Site', 'Showroom'],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-brand-border bg-brand-canvas/50 px-4 py-3">
                  <dt className="text-xs font-medium uppercase tracking-wide text-brand-muted">{label}</dt>
                  <dd className="mt-1 text-sm font-semibold text-brand-heading">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      )}

      {vehicle && (
        <AddVehicleModal
          isOpen={editOpen}
          vehicle={vehicle}
          onClose={() => setEditOpen(false)}
          onSuccess={() => {
            apiFetch(`vehicles/${vehicle.id}`)
              .then((res) => res.json())
              .then(setVehicle);
            setEditOpen(false);
          }}
        />
      )}
    </DashboardShell>
  );
}
