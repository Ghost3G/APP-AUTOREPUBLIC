import { apiFetch } from '@/src/lib/api';
import { useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import React, { useState } from 'react';

const CATEGORIES = ['Pièce d\'origine', 'Accessoire', 'Mécanique', 'Pneumatique', 'Batterie', 'Entretien', 'Freinage', 'Filtration', 'Électricité', 'Autre'];

type Props = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  lockedSite: string | null;
};

export default function AddPartModal({ isOpen, onClose, onSuccess, lockedSite }: Props) {
  const { sites } = useSiteCatalog();
  const ui = useUi();
  const [formData, setFormData] = useState({
    name: '',
    reference: '',
    brand: '',
    category: CATEGORIES[0],
    stock: '',
    price: '',
    purchase_price: '',
    currency: 'USD',
    min_stock: '5',
    site: lockedSite || 'showroom',
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch('parts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          site: lockedSite || formData.site,
          stock: formData.stock === '' ? 0 : Number(formData.stock),
          price: formData.price === '' ? 0 : Number(formData.price),
          purchase_price: formData.purchase_price === '' ? 0 : Number(formData.purchase_price),
          min_stock: formData.min_stock === '' ? 5 : Number(formData.min_stock),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Erreur lors de l\'ajout de la pièce');
      onSuccess();
      onClose();
      setFormData({
        name: '',
        reference: '',
        brand: '',
        category: CATEGORIES[0],
        stock: '',
        price: '',
        purchase_price: '',
        currency: 'USD',
        min_stock: '5',
        site: lockedSite || 'showroom',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="mb-6 text-2xl font-bold text-brand-heading">{ui.addPart}</h2>
        {error && <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">{error}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-sm font-semibold text-brand-muted">
            Nom
            <input className="modal-input mt-2" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-brand-muted">
              Référence
              <input className="modal-input mt-2" value={formData.reference} onChange={(e) => setFormData({ ...formData, reference: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold text-brand-muted">
              Marque
              <input className="modal-input mt-2" value={formData.brand} onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-brand-muted">
            Catégorie
            <select className="modal-input mt-2" value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}>
              {CATEGORIES.map((item) => <option key={item}>{item}</option>)}
            </select>
          </label>
          {!lockedSite && (
            <label className="block text-sm font-semibold text-brand-muted">
              Site de l'entrée
              <select className="modal-input mt-2" value={formData.site} onChange={(e) => setFormData({ ...formData, site: e.target.value })}>
                {sites.map((site) => <option key={site.id} value={site.id}>{site.label}</option>)}
              </select>
            </label>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm font-semibold text-brand-muted">
              Quantité reçue
              <input className="modal-input mt-2" type="number" min="0" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold text-brand-muted">
              Seuil minimum
              <input className="modal-input mt-2" type="number" min="0" value={formData.min_stock} onChange={(e) => setFormData({ ...formData, min_stock: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold text-brand-muted">
              Prix d'achat
              <input className="modal-input mt-2" type="number" min="0" value={formData.purchase_price} onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })} />
            </label>
            <label className="block text-sm font-semibold text-brand-muted">
              Prix de vente
              <input className="modal-input mt-2" type="number" min="0" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} />
            </label>
          </div>
          <label className="block text-sm font-semibold text-brand-muted">
            Devise
            <select className="modal-input mt-2" value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })}>
              <option value="USD">USD</option>
              <option value="CDF">CDF</option>
            </select>
          </label>
          <div className="flex gap-3 pt-2">
            <button type="button" className="modal-btn-cancel" onClick={onClose}>{ui.cancel}</button>
            <button type="submit" disabled={isLoading} className="flex-1 rounded-full bg-[#F5C400] px-5 py-3 text-sm font-semibold text-[#0C4A8A]">
              {isLoading ? 'Enregistrement...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
