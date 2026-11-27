import { useUi } from '@/src/lib/i18n/ui';
import { apiFetch } from '@/src/lib/api';
import React, { useState } from 'react';

type AddTransactionModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddTransactionModal({ isOpen, onClose, onSuccess }: AddTransactionModalProps) {
  const ui = useUi();
  const [formData, setFormData] = useState({
    type: 'Entrée',
    category: 'Vente',
    amount: 0,
    description: '',
    date: new Date().toISOString().slice(0, 10),
  });

  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Erreur lors de la création de la transaction');

      onSuccess();
      onClose();
      setFormData({ type: 'Entrée', category: 'Vente', amount: 0, description: '', date: new Date().toISOString().slice(0, 10) });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-brand-heading mb-6">{ui.newTransaction}</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-brand-muted mb-2">Type</label>
              <select
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                className="modal-input"
              >
                <option value="Entrée">Entrée (Encaissement)</option>
                <option value="Sortie">Sortie (Décaissement)</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-brand-muted mb-2">Catégorie</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="modal-input"
              >
                {formData.type === 'Entrée' ? (
                  <>
                    <option value="Vente">Vente Véhicule</option>
                    <option value="Service">Service Garage</option>
                    <option value="Autre">Autre Entrée</option>
                  </>
                ) : (
                  <>
                    <option value="Achat">Achat Véhicule / Pièces</option>
                    <option value="Salaire">Salaire</option>
                    <option value="Dépense journalière">Dépense journalière</option>
                    <option value="Frais">Frais Généraux</option>
                    <option value="Autre">Autre Sortie</option>
                  </>
                )}
              </select>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Montant ($)</label>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              className="modal-input"
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Description</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="modal-input"
              placeholder="Ex: Vente Toyota Prado..."
              required
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-brand-muted mb-2">Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="modal-input"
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
              className={`flex-1 rounded-full px-5 py-3 text-sm font-semibold text-white transition disabled:opacity-50 ${
                formData.type === 'Entrée' ? 'bg-green-600 hover:bg-green-500' : 'bg-red-600 hover:bg-red-500'
              }`}
            >
              {isLoading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
