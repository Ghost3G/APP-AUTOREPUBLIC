import { apiFetch } from '@/src/lib/api';
import React, { useEffect, useState } from 'react';

import type { GarageSiteId } from '@/src/lib/sites';
import { siteLabel } from '@/src/lib/sites';
import { useLocale } from '@/src/lib/localeContext';

type AddRepairModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  garageSite: GarageSiteId;
};

export default function AddRepairModal({ isOpen, onClose, onSuccess, garageSite }: AddRepairModalProps) {
  const { locale } = useLocale();
  const [employees, setEmployees] = useState<{ id: number; name: string }[]>([]);
  const [formData, setFormData] = useState({
    vehicle: '',
    client: '',
    client_phone: '',
    technician: '',
    status: 'En attente',
    cost: 0,
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    apiFetch('technicians').then((res) => res.json()).then((rows) => {
      setEmployees(Array.isArray(rows) ? rows.map((row) => ({ id: row.id, name: row.name })) : []);
    }).catch(() => setEmployees([]));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('repairs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ...formData, garage_site: garageSite }),
      });

      if (!res.ok) {
        throw new Error('Erreur lors de l\'ajout de la réparation');
      }

      onSuccess();
      onClose();
      setFormData({
        vehicle: '',
        client: '',
        client_phone: '',
        technician: '',
        status: 'En attente',
        cost: 0,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-brand-heading mb-6">
          Nouvelle réception — {siteLabel(garageSite, locale, true)}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Véhicule</label>
            <input
              type="text"
              value={formData.vehicle}
              onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
              className="modal-input"
              placeholder="Marque Modèle"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Client</label>
            <input
              type="text"
              value={formData.client}
              onChange={(e) => setFormData({ ...formData, client: e.target.value })}
              className="modal-input"
              placeholder="Nom du client"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Téléphone du client</label>
            <input
              type="tel"
              value={formData.client_phone}
              onChange={(e) => setFormData({ ...formData, client_phone: e.target.value })}
              className="modal-input"
              placeholder="+243 …"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Employé assigné</label>
            <select
              value={formData.technician}
              onChange={(e) => setFormData({ ...formData, technician: e.target.value })}
              className="modal-input"
            >
              <option value="">Choisir un employé</option>
              {employees.map((person) => <option key={person.id} value={person.name}>{person.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Coût estimé ($)</label>
            <input
              type="number"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
              className="modal-input"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Statut</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="modal-input"
            >
              <option value="En attente">En attente</option>
              <option value="En cours">En cours</option>
              <option value="Prêt">Prêt</option>
              <option value="Livré">Livré</option>
            </select>
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isLoading}
              className="modal-btn-cancel"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="btn-primary flex-1 rounded-full px-5 py-3 disabled:opacity-50"
            >
              {isLoading ? 'Ajout...' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
