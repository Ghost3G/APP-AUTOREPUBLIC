import { useUi } from '@/src/lib/i18n/ui';
import { apiFetch } from '@/src/lib/api';
import React, { useState } from 'react';

type AddImportModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddImportModal({ isOpen, onClose, onSuccess }: AddImportModalProps) {
  const ui = useUi();
  const [formData, setFormData] = useState({
    origin: '',
    quantity: 0,
    status: 'En transit',
    expectedAt: '',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('imports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Erreur lors de l\'ajout de l\'importation');

      onSuccess();
      onClose();
      setFormData({ origin: '', quantity: 0, status: 'En transit', expectedAt: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-brand-heading mb-6">{ui.newImport}</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Origine</label>
            <input
              type="text"
              value={formData.origin}
              onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
              className="modal-input"
              placeholder="ex: Dubai, Japon..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Quantité de véhicules</label>
            <input
              type="number"
              value={formData.quantity}
              onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
              className="modal-input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Statut</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="modal-input"
            >
              <option value="En transit">En transit</option>
              <option value="Dédouanement">Dédouanement</option>
              <option value="Arrivé">Arrivé</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Date d'arrivée prévue</label>
            <input
              type="text"
              value={formData.expectedAt}
              onChange={(e) => setFormData({ ...formData, expectedAt: e.target.value })}
              className="modal-input"
              placeholder="ex: 15 Nov 2024"
              required
            />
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
              {isLoading ? 'Ajout...' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
