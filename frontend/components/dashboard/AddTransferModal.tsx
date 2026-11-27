import { useUi } from '@/src/lib/i18n/ui';
import { apiFetch } from '@/src/lib/api';
import React, { useState } from 'react';

type AddTransferModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddTransferModal({ isOpen, onClose, onSuccess }: AddTransferModalProps) {
  const ui = useUi();
  const [formData, setFormData] = useState({
    vehicle: '',
    origin: 'Garage Limete',
    destination: 'Showroom',
    status: 'En planification',
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.origin === formData.destination) {
      setError("L'origine et la destination ne peuvent pas être identiques.");
      return;
    }
    
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Erreur lors de la création du transfert');

      onSuccess();
      onClose();
      setFormData({ vehicle: '', origin: 'Garage Limete', destination: 'Showroom', status: 'En planification' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-brand-heading mb-6">{ui.newTransfer}</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Véhicule concerné</label>
            <input
              type="text"
              value={formData.vehicle}
              onChange={(e) => setFormData({ ...formData, vehicle: e.target.value })}
              className="modal-input"
              placeholder="ex: Toyota Prado"
              required
            />
          </div>
          
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-sm font-semibold text-brand-muted mb-2">Origine</label>
              <select
                value={formData.origin}
                onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
                className="modal-input"
              >
                <option value="Garage Limete">Garage Limete</option>
                <option value="Garage Gombe">Garage Gombe</option>
                <option value="Showroom">Showroom</option>
                <option value="Port/Douane">Port / Douane</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-sm font-semibold text-brand-muted mb-2">Destination</label>
              <select
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                className="modal-input"
              >
                <option value="Showroom">Showroom</option>
                <option value="Garage Limete">Garage Limete</option>
                <option value="Garage Gombe">Garage Gombe</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Statut initial</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="modal-input"
            >
              <option value="En planification">En planification</option>
              <option value="En transit">En transit</option>
              <option value="Terminé">Terminé</option>
              <option value="Annulé">Annulé</option>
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
              className="flex-1 rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white hover:bg-red-500 transition disabled:opacity-50"
            >
              {isLoading ? 'Création...' : 'Créer le transfert'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
