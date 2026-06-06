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
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                className="input-field rounded-full px-5 py-3"
                required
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
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Prix d&apos;achat ($)</label>
              <input
                type="number"
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Prix de vente cible ($)</label>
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
