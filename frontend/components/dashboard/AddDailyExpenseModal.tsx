import { apiFetch } from '@/src/lib/api';
import React, { useEffect, useState } from 'react';
import { useUi } from '@/src/lib/i18n/ui';
import { siteLabel } from '@/src/lib/sites';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import { useLocale } from '@/src/lib/localeContext';

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  defaultSite?: string;
};

export default function AddDailyExpenseModal({ isOpen, onClose, onSuccess, defaultSite = 'showroom' }: Props) {
  const { locale } = useLocale();
  const ui = useUi();
  const { sites } = useSiteCatalog();
  const [formData, setFormData] = useState({
    site: defaultSite,
    category: 'Carburant',
    amount: 0,
    description: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData((prev) => ({
        ...prev,
        site: defaultSite,
        date: new Date().toISOString().slice(0, 10),
      }));
      setError(null);
    }
  }, [isOpen, defaultSite]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('daily-expenses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Erreur lors de l\'enregistrement');
      }

      onSuccess();
      onClose();
      setFormData({
        site: defaultSite,
        category: 'Carburant',
        amount: 0,
        description: '',
        date: new Date().toISOString().slice(0, 10),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="mb-6 text-2xl font-bold text-brand-heading">{ui.newExpense}</h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-muted">Extension</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {sites.map((site) => (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, site: site.id })}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    formData.site === site.id
                      ? 'border-brand-red bg-red-50 text-brand-red dark:bg-red-500/10'
                      : 'border-brand-border text-brand-muted hover:bg-[var(--hover-subtle)]'
                  }`}
                >
                  {site.label}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-brand-muted">
              Cette dépense sera déduite du total des entrées{' '}
              {formData.site === 'showroom' ? 'Showroom (ventes)' : `${siteLabel(formData.site, locale, true)} (factures / OT)`}.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Catégorie</label>
              <select
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                className="input-field rounded-full px-5 py-3"
              >
                <option value="Carburant">Carburant</option>
                <option value="Repas">Repas / Restauration</option>
                <option value="Fournitures">Fournitures</option>
                <option value="Transport">Transport</option>
                <option value="Entretien">Entretien local</option>
                <option value="Autre">Autre</option>
              </select>
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Montant ($)</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                className="input-field rounded-full px-5 py-3"
                required
              />
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-muted">Description</label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="input-field rounded-full px-5 py-3"
              placeholder="Ex: Carburant livraison véhicule..."
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-muted">Date</label>
            <input
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
              className="input-field rounded-full px-5 py-3"
              required
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} disabled={isLoading} className="btn-outline flex-1 rounded-full">
              Annuler
            </button>
            <button type="submit" disabled={isLoading} className="btn-primary flex-1 rounded-full disabled:opacity-50">
              {isLoading ? 'Enregistrement...' : 'Enregistrer la dépense'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
