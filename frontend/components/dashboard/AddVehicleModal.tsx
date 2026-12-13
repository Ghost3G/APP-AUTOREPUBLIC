import BrandField from '@/components/ui/BrandField';
import { apiUrl } from '@/src/lib/api';
import React, { useEffect, useState } from 'react';
import type { Vehicle } from '@/types';

type AddVehicleModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  vehicle?: Vehicle | null;
};

const emptyForm = {
  brand: '',
  model: '',
  year: new Date().getFullYear(),
  mileage: 0,
  vin: '',
  status: 'disponible',
  purchasePrice: 0,
  salePrice: 0,
  coverImage: '/images/cars/placeholder.png',
  currency: 'USD',
  origin: 'Achat Auto Rechange',
  vehicle_type: 'Occasion',
  condition_state: '',
  color: '',
  fuel: '',
  supplier: '',
  entry_date: new Date().toISOString().slice(0, 10),
  keys_count: 0,
  observations: '',
  site: 'showroom',
};

export default function AddVehicleModal({ isOpen, onClose, onSuccess, vehicle = null }: AddVehicleModalProps) {
  const isEdit = Boolean(vehicle);
  const [formData, setFormData] = useState(emptyForm);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    if (vehicle) {
      setFormData({
        brand: vehicle.brand ?? '',
        model: vehicle.model ?? '',
        year: vehicle.year ?? new Date().getFullYear(),
        mileage: Number(vehicle.mileage) || 0,
        vin: vehicle.vin ?? '',
        status: vehicle.status ?? 'disponible',
        purchasePrice: Number(vehicle.purchasePrice) || 0,
        salePrice: Number(vehicle.salePrice) || 0,
        coverImage: vehicle.coverImage ?? '/images/cars/placeholder.png',
        currency: vehicle.currency || 'USD',
        origin: vehicle.origin || 'Achat Auto Rechange',
        vehicle_type: vehicle.vehicle_type || 'Occasion',
        condition_state: vehicle.condition_state || '',
        color: vehicle.color || '',
        fuel: vehicle.fuel || '',
        supplier: vehicle.supplier || '',
        entry_date: vehicle.entry_date || new Date().toISOString().slice(0, 10),
        keys_count: Number(vehicle.keys_count) || 0,
        observations: vehicle.observations || '',
        site: vehicle.site || 'showroom',
      });
    } else {
      setFormData(emptyForm);
    }
    setError(null);
  }, [isOpen, vehicle]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const url = isEdit ? apiUrl(`vehicles/${vehicle!.id}`) : apiUrl('vehicles');
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        throw new Error(isEdit ? 'Erreur lors de la modification' : 'Erreur lors de l\'ajout du véhicule');
      }

      onSuccess();
      onClose();
      if (!isEdit) setFormData(emptyForm);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="mb-6 text-2xl font-bold text-brand-heading">
          {isEdit ? 'Modifier le véhicule' : 'Ajouter un véhicule'}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Marque</label>
              <BrandField
                required
                value={formData.brand}
                onChange={(brand) => setFormData({ ...formData, brand })}
                className="input-field rounded-full px-5 py-3"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Modèle</label>
              <input
                type="text"
                value={formData.model}
                onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Année</label>
              <input
                type="number"
                value={formData.year}
                onChange={(e) => setFormData({ ...formData, year: parseInt(e.target.value, 10) || 0 })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Kilométrage</label>
              <input
                type="number"
                value={formData.mileage}
                onChange={(e) => setFormData({ ...formData, mileage: parseInt(e.target.value, 10) || 0 })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="mb-2 block text-sm font-semibold text-brand-muted">VIN (Numéro de châssis)</label>
              <input
                type="text"
                value={formData.vin}
                onChange={(e) => setFormData({ ...formData, vin: e.target.value })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Devise</label>
              <select value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} className="input-field rounded-full px-5 py-3">
                <option value="USD">USD</option>
                <option value="CDF">CDF</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Site</label>
              <select value={formData.site} onChange={(e) => setFormData({ ...formData, site: e.target.value })} className="input-field rounded-full px-5 py-3">
                <option value="showroom">Showroom</option>
                <option value="garage_limete">Garage Limete</option>
                <option value="garage_gombe">Garage Gombe</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Origine</label>
              <select value={formData.origin} onChange={(e) => setFormData({ ...formData, origin: e.target.value })} className="input-field rounded-full px-5 py-3">
                <option>Achat Auto Rechange</option>
                <option>Dépôt-vente</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Type</label>
              <select value={formData.vehicle_type} onChange={(e) => setFormData({ ...formData, vehicle_type: e.target.value })} className="input-field rounded-full px-5 py-3">
                <option>Occasion</option>
                <option>Neuf</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Couleur</label>
              <input type="text" value={formData.color} onChange={(e) => setFormData({ ...formData, color: e.target.value })} className="input-field rounded-full px-5 py-3" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Carburant</label>
              <select value={formData.fuel} onChange={(e) => setFormData({ ...formData, fuel: e.target.value })} className="input-field rounded-full px-5 py-3">
                <option value="">—</option>
                <option>Essence</option>
                <option>Diesel</option>
                <option>Hybride</option>
                <option>Électrique</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Fournisseur</label>
              <input type="text" value={formData.supplier} onChange={(e) => setFormData({ ...formData, supplier: e.target.value })} className="input-field rounded-full px-5 py-3" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Clés remises</label>
              <input type="number" value={formData.keys_count} onChange={(e) => setFormData({ ...formData, keys_count: parseInt(e.target.value, 10) || 0 })} className="input-field rounded-full px-5 py-3" />
            </div>
            <div className="col-span-2">
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Observations</label>
              <input type="text" value={formData.observations} onChange={(e) => setFormData({ ...formData, observations: e.target.value })} className="input-field rounded-full px-5 py-3" />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Prix d&apos;achat</label>
              <input
                type="number"
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Prix de vente cible</label>
              <input
                type="number"
                value={formData.salePrice}
                onChange={(e) => setFormData({ ...formData, salePrice: parseFloat(e.target.value) || 0 })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div className="col-span-2">
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Statut</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="input-field rounded-full px-5 py-3"
              >
                <option value="disponible">Disponible</option>
                <option value="reserve">Réservé</option>
                <option value="vendu">Vendu</option>
              </select>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} disabled={isLoading} className="btn-outline flex-1 rounded-full">
              Annuler
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary flex-1 rounded-full disabled:opacity-50">
              {isLoading ? 'Enregistrement...' : isEdit ? 'Enregistrer' : 'Créer le véhicule'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
