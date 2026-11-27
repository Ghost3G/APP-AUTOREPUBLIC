'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import DashboardShell from '@/components/dashboard/Shell';
import AddDailyExpenseModal from '@/components/dashboard/AddDailyExpenseModal';
import StatCard from '@/components/ui/StatCard';
import {
  apiFetch,
  fetchDailyExpenseSummary,
  fetchDailyExpenses,
  type DailyExpense,
  type DailyExpenseSummary,
} from '@/src/lib/api';
import { socket, useAuth } from '@/src/lib/authContext';
import { useToast } from '@/components/ui/Toast';
import { siteLabel, normalizeExpenseSite } from '@/src/lib/sites';
import { useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import { useLocale } from '@/src/lib/localeContext';
import { Car, Hammer, Plus, Receipt, Trash2 } from 'lucide-react';

function formatMoney(value: number) {
  return `${value.toLocaleString('fr-FR')} $`;
}

export default function DepensesPageClient() {
  const searchParams = useSearchParams();
  const initialSite = normalizeExpenseSite(searchParams.get('site'));
  const { hasRole } = useAuth();
  const { success, error: toastError } = useToast();
  const { locale } = useLocale();
  const { sites } = useSiteCatalog();
  const ui = useUi();

  const siteTabs = useMemo(
    () => [
      { id: 'all' as const, label: ui.global, icon: Receipt },
      { id: 'showroom' as const, label: ui.showroomSales, icon: Car },
      ...sites.filter((site) => site.id !== 'showroom').map((site) => ({
        id: site.id,
        label: site.label || siteLabel(site.id, locale, true),
        icon: Hammer,
      })),
    ],
    [locale, sites, ui]
  );

  const [activeTab, setActiveTab] = useState<string>(initialSite ?? 'all');
  const [expenses, setExpenses] = useState<DailyExpense[]>([]);
  const [summary, setSummary] = useState<DailyExpenseSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const [loadError, setLoadError] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const [list, sum] = await Promise.all([
        fetchDailyExpenses(activeTab === 'all' ? undefined : activeTab),
        fetchDailyExpenseSummary(),
      ]);
      setExpenses(Array.isArray(list) ? list : []);
      setSummary(sum);
    } catch (err) {
      setExpenses([]);
      setSummary(null);
      setLoadError(err instanceof Error ? err.message : 'Impossible de charger les dépenses');
    } finally {
      setIsLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useEffect(() => {
    const refresh = () => loadData();
    socket.on('daily-expense:added', refresh);
    socket.on('daily-expense:deleted', refresh);
    return () => {
      socket.off('daily-expense:added', refresh);
      socket.off('daily-expense:deleted', refresh);
    };
  }, [loadData]);

  const stats = useMemo(() => {
    if (!summary) return null;
    if (activeTab === 'showroom') return summary.showroom;
    if (activeTab === 'garage_limete') return summary.garage_limete;
    if (activeTab === 'garage_gombe') return summary.garage_gombe;
    return summary.general;
  }, [summary, activeTab]);

  const modalDefaultSite = activeTab !== 'all' ? activeTab : 'showroom';

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer cette dépense ? Le total net sera recalculé.')) return;
    try {
      const res = await apiFetch(`daily-expenses/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression');
      setExpenses((prev) => prev.filter((e) => e.id !== id));
      loadData();
      success('Dépense supprimée');
    } catch (err) {
      toastError(err instanceof Error ? err.message : 'Erreur de suppression');
    }
  };

  return (
    <DashboardShell active="depenses">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2">
            {siteTabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`inline-flex items-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold transition ${
                  activeTab === id
                    ? 'border-brand-red bg-brand-red text-white'
                    : 'border-brand-border bg-brand-surface text-brand-muted hover:bg-[var(--hover-subtle)]'
                }`}
              >
                <Icon size={16} />
                {label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            <Plus size={16} />
            Nouvelle dépense
          </button>
        </div>

        {loadError && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600">
            {loadError}. Vérifiez que le serveur backend est démarré (<code className="text-xs">npm run dev</code> dans le dossier backend).
          </div>
        )}

        {stats && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard title="Entrées brutes" value={formatMoney(stats.gross)} accent="green" subtitle="Ventes ou factures" />
            <StatCard title="Dépenses du jour" value={formatMoney(stats.todayExpenses)} accent="orange" subtitle="Aujourd'hui" />
            <StatCard title="Total dépenses" value={formatMoney(stats.expenses)} accent="red" subtitle="Cumul déduit" />
            <StatCard
              title="Net (entrées − dépenses)"
              value={formatMoney(stats.net)}
              accent={stats.net >= 0 ? 'blue' : 'red'}
              subtitle="Solde extension"
            />
          </div>
        )}

        <section className="card-white overflow-hidden">
          <div className="border-b border-brand-border px-5 py-4">
            <h2 className="text-lg font-semibold text-brand-heading">{ui.expenseJournal}</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="table-head">
                <tr>
                  <th className="table-th">{ui.ref}</th>
                  <th className="table-th">{ui.extension}</th>
                  <th className="table-th">{ui.category}</th>
                  <th className="table-th">{ui.description}</th>
                  <th className="table-th">{ui.amount}</th>
                  <th className="table-th">{ui.date}</th>
                  <th className="table-th text-right">{ui.actions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-brand-muted">
                      Chargement...
                    </td>
                  </tr>
                ) : expenses.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-5 py-10 text-center text-brand-muted">
                      Aucune dépense enregistrée
                    </td>
                  </tr>
                ) : (
                  expenses.map((item) => (
                    <tr key={item.id} className="table-row-hover">
                      <td className="table-td font-medium">{item.reference}</td>
                      <td className="table-td">
                        <span className={`badge-${item.site === 'showroom' ? 'red' : 'blue'} capitalize`}>
                          {siteLabel(normalizeExpenseSite(item.site) ?? 'showroom', locale, true)}
                        </span>
                      </td>
                      <td className="table-td text-brand-muted">{item.category}</td>
                      <td className="table-td max-w-[220px] truncate text-brand-muted">{item.description}</td>
                      <td className="table-td font-semibold text-brand-red">−{formatMoney(Number(item.amount))}</td>
                      <td className="table-td text-brand-muted">{item.date}</td>
                      <td className="table-td text-right">
                        {hasRole(['ADMIN', 'SUPER_ADMIN', 'COMPTABLE']) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(item.id)}
                            className="rounded-lg p-1.5 text-red-500 transition hover:bg-red-500/10 dark:hover:bg-red-500/10"
                            title="Supprimer"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      <AddDailyExpenseModal
        isOpen={isModalOpen}
        defaultSite={modalDefaultSite}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {
          success('Dépense enregistrée — totaux mis à jour');
          loadData();
        }}
      />
    </DashboardShell>
  );
}
