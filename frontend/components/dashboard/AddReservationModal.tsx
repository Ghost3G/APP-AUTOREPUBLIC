import { useUi } from '@/src/lib/i18n/ui';
import { apiFetch } from '@/src/lib/api';
import React, { useState } from 'react';

type AddReservationModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddReservationModal({ isOpen, onClose, onSuccess }: AddReservationModalProps) {
  const ui = useUi();
  const [formData, setFormData] = useState({
    vehicle: '',
    client: '',
    amount_paid: 0,
    total_price: 0,
    date: new Date().toISOString().split('T')[0],
    status: 'Active',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('reservations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Erreur lors de la création de la réservation');

      onSuccess();
      onClose();
      setFormData({ vehicle: '', client: '', amount_paid: 0, total_price: 0, date: new Date().toISOString().split('T')[0], status: 'Active' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-brand-heading mb-6">{ui.newReservation}</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Véhicule réservé</label>
            <input
              type="text"
              value={formData.vehicle}
              onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
              className="modal-input"
              placeholder="ex: Nissan Patrol"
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
              placeholder="ex: Jean Dupont"
              required
            />
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-brand-muted mb-2">Acompte payé ($)</label>
              <input
                type="number"
                value={formData.amount_paid}
                onChange={(e) => setFormData({ ...formData, amount_paid: parseFloat(e.target.value) || 0 })}
                className="modal-input"
                required
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-semibold text-brand-muted mb-2">Prix total ($)</label>
              <input
                type="number"
                value={formData.total_price}
                onChange={(e) => setFormData({ ...formData, total_price: parseFloat(e.target.value) || 0 })}
                className="modal-input"
                required
              />
            </div>
          </div>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-brand-muted mb-2">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="modal-input"
                required
              />
            </div>
            <div className="flex-1">
              <label className="block text-sm font-semibold text-brand-muted mb-2">Statut</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="modal-input"
              >
                <option value="Active">Active</option>
                <option value="Convertie en Vente">Convertie en Vente</option>
                <option value="Annulée">Annulée</option>
              </select>
            </div>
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
              className="flex-1 rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-500 transition disabled:opacity-50"
            >
              {isLoading ? 'Création...' : 'Réserver'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
