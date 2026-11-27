import { apiFetch } from '@/src/lib/api';
import type { InvoiceDocType } from '@/src/lib/invoice';
import { useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import React, { useEffect, useState } from 'react';

type AddInvoiceModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  docType?: InvoiceDocType;
  defaultSite?: string;
};

export default function AddInvoiceModal({
  isOpen,
  onClose,
  onSuccess,
  docType = 'facture',
  defaultSite = 'showroom',
}: AddInvoiceModalProps) {
  const { sites } = useSiteCatalog();
  const ui = useUi();
  const isProforma = docType === 'proforma';

  const [formData, setFormData] = useState({
    client: '',
    amount: 0,
    status: isProforma ? 'Proforma' : 'En attente',
    date: new Date().toISOString().slice(0, 10),
    site: defaultSite,
    description: isProforma ? 'Devis estimatif — prestations Auto Rechange' : 'Prestations Auto Rechange',
    currency: 'USD',
    lines: '',
  });

  const [lineRows, setLineRows] = useState([{ name: '', qty: '1', price: '' }]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData({
        client: '',
        amount: 0,
        status: isProforma ? 'Proforma' : 'En attente',
        date: new Date().toISOString().slice(0, 10),
        site: defaultSite,
        description: isProforma ? 'Devis estimatif — prestations Auto Rechange' : 'Prestations Auto Rechange',
        currency: 'USD',
        lines: '',
      });
      setLineRows([{ name: '', qty: '1', price: '' }]);
      setError(null);
    }
  }, [isOpen, isProforma, defaultSite]);

  const lineTotal = lineRows.reduce((sum, row) => sum + (Number(row.qty) || 0) * (Number(row.price) || 0), 0);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const res = await apiFetch('invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formData,
          amount: lineTotal || formData.amount,
          lines: lineRows.filter((row) => row.name.trim()).map((row) => `${row.name.trim()} ; ${row.qty || 1} ; ${row.price || 0}`).join('\n'),
          doc_type: docType,
        }),
      });

      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Erreur lors de la création du document');
      }

      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-[2rem] border border-brand-border bg-brand-surface p-8 shadow-2xl">
        <h2 className="mb-6 text-2xl font-bold text-brand-heading">
          {isProforma ? 'Nouvelle facture proforma' : 'Nouvelle facture'}
        </h2>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-muted">Site / extension</label>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {sites.map((site) => (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, site: site.id })}
                  className={`rounded-xl border px-3 py-3 text-sm font-semibold transition ${
                    formData.site === site.id
                      ? 'border-brand-red bg-red-50 text-brand-red dark:bg-red-500/10'
                      : 'border-brand-border text-brand-muted hover:bg-[var(--hover-subtle)]'
                  }`}
                >
                  {site.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-muted">Client ou entreprise</label>
            <input
              type="text"
              value={formData.client}
              onChange={(e) => setFormData({ ...formData, client: e.target.value })}
              className="modal-input"
              required
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-semibold text-brand-muted">Description des prestations</label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="modal-input min-h-[80px] resize-y"
              required
            />
          </div>

          <div className="space-y-2">
            <label className="block text-sm font-semibold text-brand-muted">Lignes</label>
            {lineRows.map((row, index) => (
              <div key={index} className="grid grid-cols-[1fr_4.5rem_6rem_auto] gap-2">
                <input value={row.name} onChange={(e) => setLineRows(lineRows.map((item, i) => i === index ? { ...item, name: e.target.value } : item))} className="modal-input" placeholder="Désignation" />
                <input value={row.qty} onChange={(e) => setLineRows(lineRows.map((item, i) => i === index ? { ...item, qty: e.target.value } : item))} className="modal-input" placeholder="Qté" />
                <input value={row.price} onChange={(e) => setLineRows(lineRows.map((item, i) => i === index ? { ...item, price: e.target.value } : item))} className="modal-input" placeholder="Prix" />
                <button type="button" onClick={() => setLineRows(lineRows.filter((_, i) => i !== index))} className="text-xs text-red-500">Retirer</button>
              </div>
            ))}
            <button type="button" onClick={() => setLineRows([...lineRows, { name: '', qty: '1', price: '' }])} className="text-sm font-semibold text-[#0C4A8A]">{ui.addLine}</button>
            <p className="text-sm font-semibold text-brand-heading">Total des lignes : {lineTotal.toLocaleString('fr-FR')} {formData.currency}</p>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Devise</label>
              <select value={formData.currency} onChange={(e) => setFormData({ ...formData, currency: e.target.value })} className="modal-input">
                <option value="USD">USD</option>
                <option value="CDF">CDF</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Montant TTC</label>
              <input
                type="number"
                min="0"
                step="0.01"
                value={formData.amount || ''}
                onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
                className="modal-input"
                required
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Date</label>
              <input
                type="date"
                value={formData.date}
                onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                className="modal-input"
                required
              />
            </div>
          </div>

          {!isProforma && (
            <div>
              <label className="mb-2 block text-sm font-semibold text-brand-muted">Statut</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="modal-input"
              >
                <option value="En attente">En attente</option>
                <option value="Impayée">Impayée</option>
                <option value="Payée">Payée</option>
                <option value="Relance">Relance</option>
                <option value="Annulée">Annulée</option>
              </select>
            </div>
          )}

          {isProforma && (
            <p className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-500/10 dark:text-amber-200">
              La proforma est un devis estimatif. Elle n&apos;est pas comptabilisée dans les revenus tant qu&apos;elle
              n&apos;est pas convertie en facture définitive.
            </p>
          )}

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} disabled={isLoading} className="modal-btn-cancel">
              Annuler
            </button>
            <button
              type="submit"
              disabled={isLoading}
              className="flex-1 rounded-full bg-red-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-red-500 disabled:opacity-50"
            >
              {isLoading ? 'Création...' : isProforma ? 'Créer la proforma' : 'Créer la facture'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
