'use client';

import { apiFetch } from '@/src/lib/api';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddPartModal from '@/components/dashboard/AddPartModal';
import { useAuth, socket } from '@/src/lib/authContext';
import { assignedSite, isGlobalRole, readViewSite, siteLabel, VIEW_SITE_EVENT } from '@/src/lib/sites';
import { useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import { useLocale } from '@/src/lib/localeContext';
import { Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

type Stocks = Record<string, number>;

interface Part {
  id: number;
  reference: string;
  name: string;
  category: string;
  brand?: string;
  stock: number;
  price: number;
  purchase_price?: number;
  currency?: string;
  min_stock: number;
  alert?: boolean;
  site?: string;
  stocks?: Stocks;
  alertSites?: string[];
  photo?: string;
}

export default function StockPage() {
  const { user, hasRole } = useAuth();
  const { locale } = useLocale();
  const { sites } = useSiteCatalog();
  const ui = useUi();
  const siteIds = sites.map((site) => site.id);
  const [viewedSite, setViewedSite] = useState<string | null>(null);
  const scope = assignedSite(user) || (isGlobalRole(user?.role) ? viewedSite : null);
  const [parts, setParts] = useState<Part[]>([]);
  const [query, setQuery] = useState('');
  const [onlyAlerts, setOnlyAlerts] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [sale, setSale] = useState<{ part: Part; quantity: string; client: string; site: string } | null>(null);
  const [transfer, setTransfer] = useState<{ part: Part; from: string; to: string; quantity: string } | null>(null);
  const [notice, setNotice] = useState('');

  const uploadPhoto = async (id: number, file?: File) => {
    if (!file) return;
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    const sent = await apiFetch('attachments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity: 'part', entity_id: String(id), name: file.name, mime: file.type, fileContent: btoa(binary) }),
    });
    const row = await sent.json();
    if (row.path) await apiFetch(`parts/${id}/photo`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ photo: row.path }) });
  };

  const sendTransfer = async () => {
    if (!transfer) return;
    const res = await apiFetch(`parts/${transfer.part.id}/transfer`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: transfer.from, to: transfer.to, quantity: Number(transfer.quantity) }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) { setNotice(body.error || 'Transfert refusé'); return; }
    setTransfer(null);
    loadParts();
  };

  const loadParts = () => {
    apiFetch('parts')
      .then((res) => res.json())
      .then((data) => {
        setParts(Array.isArray(data) ? data : []);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  };

  useEffect(() => {
    const sync = () => setViewedSite(readViewSite());
    sync();
    window.addEventListener(VIEW_SITE_EVENT, sync);
    return () => window.removeEventListener(VIEW_SITE_EVENT, sync);
  }, []);

  useEffect(() => {
    loadParts();
    const refresh = () => loadParts();
    socket.on('stock:changed', refresh);
    return () => {
      socket.off('stock:changed', refresh);
    };
  }, [scope]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parts.filter((part) => {
      if (onlyAlerts && !part.alert) return false;
      if (!q) return true;
      return [part.reference, part.name, part.category, part.brand].join(' ').toLowerCase().includes(q);
    });
  }, [parts, query, onlyAlerts]);

  const alerts = parts.filter((part) => part.alert);
  const value = parts.reduce((sum, part) => sum + part.stock * (part.purchase_price || part.price || 0), 0);

  const qty = (part: Part, site: string) => (scope ? part.stock : part.stocks?.[site] ?? 0);

  const sell = async () => {
    if (!sale) return;
    const quantity = Number(sale.quantity);
    if (!Number.isFinite(quantity) || quantity <= 0) return;
    const res = await apiFetch(`parts/${sale.part.id}/sell`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ quantity, client: sale.client, site: scope || sale.site }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setNotice(data.error || 'Vente impossible');
      return;
    }
    setSale(null);
    setNotice('Vente enregistrée. Le stock du site est à jour.');
    loadParts();
  };

  const remove = async (id: number) => {
    if (!confirm('Retirer cette pièce du catalogue ?')) return;
    const res = await apiFetch(`parts/${id}`, { method: 'DELETE' });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setNotice(data.error || 'Suppression refusée');
      return;
    }
    setParts((prev) => prev.filter((part) => part.id !== id));
  };

  return (
    <DashboardShell active="stock">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-brand-muted">
            {scope ? `${ui.stockOf} ${siteLabel(scope, locale, true)}` : ui.sharedCatalog}
          </p>
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            {ui.addPart}
          </button>
        </div>

        {notice && <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">{notice}</div>}

        {alerts.length > 0 && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800">
            <p className="font-semibold">{alerts.length} {ui.belowMin}</p>
            <ul className="mt-2 space-y-1">
              {alerts.slice(0, 6).map((part) => (
                <li key={part.id}>
                  {part.name}
                  {scope
                    ? ` — ${part.stock} restant${part.stock > 1 ? 's' : ''}`
                    : ` — ${(part.alertSites || []).map((site) => `${siteLabel(site, locale)} : ${part.stocks?.[site] ?? 0}`).join(', ')}`}
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <StatCard title="Articles" value={String(parts.length)} accent="blue" subtitle={scope ? 'Visibles sur ce site' : 'Catalogue'} />
          <StatCard title="Stock faible" value={String(alerts.length)} accent="orange" subtitle="Sous le seuil" />
          <StatCard title="Valeur stock" value={`${value.toLocaleString('fr-FR')} $`} accent="green" subtitle={scope ? 'Ce site' : 'Tous les sites'} />
        </div>

        <section className="card-white overflow-hidden">
          <div className="flex flex-wrap items-center gap-3 border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">{ui.partsTitle}</h2>
            <input
              className="input-field ml-auto w-full max-w-xs"
              placeholder={ui.scanRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button type="button" className={`rounded-full px-4 py-2 text-sm font-semibold ${onlyAlerts ? 'bg-[#F5C400] text-[#0C4A8A]' : 'border border-brand-border text-brand-muted'}`} onClick={() => setOnlyAlerts((v) => !v)}>
              {ui.alerts}
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm text-brand-heading">
              <thead className="table-head text-brand-muted">
                <tr>
                  <th className="px-5 py-4">{ui.reference}</th>
                  <th className="px-5 py-4">{ui.name}</th>
                  <th className="px-5 py-4">{ui.category}</th>
                  {scope ? <th className="px-5 py-4">{ui.quantity}</th> : siteIds.map((site) => <th key={site} className="px-5 py-4">{siteLabel(site, locale)}</th>)}
                  <th className="px-5 py-4">{ui.threshold}</th>
                  <th className="px-5 py-4">{ui.price}</th>
                  <th className="px-5 py-4 text-right">{ui.actions}</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr><td colSpan={8} className="px-5 py-8 text-center text-brand-muted">{ui.loadingParts}</td></tr>
                ) : visible.length === 0 ? (
                  <tr><td colSpan={8} className="px-5 py-8 text-center text-brand-muted">{ui.noPart}</td></tr>
                ) : visible.map((part) => (
                  <tr key={part.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 font-medium">
                      {part.photo ? <img src={part.photo} alt="" className="mb-1 h-10 w-10 rounded object-cover" /> : null}
                      {part.reference}
                    </td>
                    <td className="px-5 py-4">{part.name}{part.brand ? <span className="block text-xs text-brand-muted">{part.brand}</span> : null}</td>
                    <td className="px-5 py-4 text-brand-muted">{part.category}</td>
                    {scope ? (
                      <td className={`px-5 py-4 font-semibold ${part.alert ? 'text-red-600' : ''}`}>{part.stock}</td>
                    ) : siteIds.map((site) => {
                      const count = qty(part, site);
                      const low = count <= part.min_stock;
                      return <td key={site} className={`px-5 py-4 font-semibold ${low ? 'text-red-600' : ''}`}>{count}</td>;
                    })}
                    <td className="px-5 py-4 text-brand-muted">{part.min_stock}</td>
                    <td className="px-5 py-4 font-semibold">{part.price.toLocaleString('fr-FR')} {part.currency === 'CDF' ? 'FC' : '$'}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        type="button"
                        className="mr-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-[#0C4A8A]"
                        onClick={() => setSale({ part, quantity: '1', client: '', site: scope || 'showroom' })}
                      >
                        {ui.sell}
                      </button>
                      <button type="button" className="mr-2 rounded-lg px-3 py-1.5 text-xs font-semibold text-brand-heading" onClick={() => setTransfer({ part, from: scope || 'showroom', to: 'garage_limete', quantity: '1' })}>
                        {ui.transfer}
                      </button>
                      <label className="mr-2 cursor-pointer text-xs font-semibold text-[#0C4A8A]">
                        Photo
                        <input type="file" accept="image/*" className="hidden" onChange={(e) => uploadPhoto(part.id, e.target.files?.[0])} />
                      </label>
                      {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                        <button type="button" onClick={() => remove(part.id)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10" title={ui.delete}>
                          <Trash2 size={16} />
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {sale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-3xl border border-brand-border bg-brand-surface p-6">
            <h3 className="text-lg font-semibold text-brand-heading">{ui.sell} {sale.part.name}</h3>
            <div className="mt-4 space-y-3">
              {!scope && (
                <select className="input-field w-full" value={sale.site} onChange={(e) => setSale({ ...sale, site: e.target.value })}>
                  {siteIds.map((site) => <option key={site} value={site}>{siteLabel(site, locale, true)} — {qty(sale.part, site)} en stock</option>)}
                </select>
              )}
              <input className="input-field w-full" type="number" min="1" value={sale.quantity} onChange={(e) => setSale({ ...sale, quantity: e.target.value })} />
              <input className="input-field w-full" placeholder={ui.client} value={sale.client} onChange={(e) => setSale({ ...sale, client: e.target.value })} />
            </div>
            <div className="mt-5 flex gap-3">
              <button type="button" className="modal-btn-cancel" onClick={() => setSale(null)}>{ui.cancel}</button>
              <button type="button" className="flex-1 rounded-full bg-[#F5C400] py-3 text-sm font-semibold text-[#0C4A8A]" onClick={sell}>{ui.confirmSale}</button>
            </div>
          </div>
        </div>
      )}

      {transfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md space-y-3 rounded-3xl border border-brand-border bg-brand-surface p-6">
            <h3 className="text-lg font-semibold text-brand-heading">{ui.transfer} {transfer.part.name}</h3>
            <select className="input-field w-full" value={transfer.from} onChange={(e) => setTransfer({ ...transfer, from: e.target.value })}>
              {siteIds.map((site) => <option key={site} value={site}>{ui.from} {siteLabel(site, locale)}</option>)}
            </select>
            <select className="input-field w-full" value={transfer.to} onChange={(e) => setTransfer({ ...transfer, to: e.target.value })}>
              {siteIds.map((site) => <option key={site} value={site}>{ui.to} {siteLabel(site, locale)}</option>)}
            </select>
            <input className="input-field w-full" type="number" min="1" value={transfer.quantity} onChange={(e) => setTransfer({ ...transfer, quantity: e.target.value })} />
            <div className="flex gap-3">
              <button type="button" className="modal-btn-cancel" onClick={() => setTransfer(null)}>{ui.cancel}</button>
              <button type="button" className="flex-1 rounded-full bg-[#F5C400] py-3 text-sm font-semibold text-[#0C4A8A]" onClick={sendTransfer}>{ui.transfer}</button>
            </div>
          </div>
        </div>
      )}

      <AddPartModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSuccess={loadParts} lockedSite={scope} />
    </DashboardShell>
  );
}
