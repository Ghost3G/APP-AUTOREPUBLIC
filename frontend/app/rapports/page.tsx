'use client';

import { useState, useEffect, useRef } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import ReportsChart from '@/components/dashboard/ReportsChart';
import StatCard from '@/components/ui/StatCard';
import { A4Frame } from '@/components/print/A4Frame';
import { apiFetch } from '@/src/lib/api';
import { downloadElementAsPdf } from '@/src/lib/invoice';
import { useAuth } from '@/src/lib/authContext';
import { Lock } from 'lucide-react';

type StatsData = {
  showroomRevenue: number;
  garageRevenue: number;
  netProfit: number;
  showroomExpenses?: number;
  garageExpenses?: number;
};

export default function RapportsPage() {
  const { hasRole } = useAuth();
  const [stats, setStats] = useState<StatsData>({
    showroomRevenue: 0,
    garageRevenue: 0,
    netProfit: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [preview, setPreview] = useState(false);
  const sheetRef = useRef<HTMLElement>(null);

  useEffect(() => {
    apiFetch('stats')
      .then((res) => res.json())
      .then((data) => {
        setStats(data);
        setIsLoading(false);
      })
      .catch((err) => {
        console.error('Erreur de chargement des stats:', err);
        setIsLoading(false);
      });
  }, []);

  if (!hasRole(['SUPER_ADMIN', 'ADMIN'])) {
    return (
      <DashboardShell active="rapports">
        <div className="flex h-[60vh] flex-col items-center justify-center text-center">
          <div className="mb-4 rounded-full bg-red-100 p-4 text-red-600 dark:bg-red-500/15 dark:text-red-400">
            <Lock size={32} />
          </div>
          <h2 className="text-2xl font-bold text-brand-heading">Accès restreint</h2>
          <p className="mt-2 max-w-md text-brand-muted">
            Seuls les administrateurs peuvent consulter les rapports financiers globaux de l&apos;entreprise.
          </p>
        </div>
      </DashboardShell>
    );
  }

  const showroomExpenseHint =
    stats.showroomExpenses && stats.showroomExpenses > 0
      ? `Dépenses déduites : ${stats.showroomExpenses.toLocaleString('fr-FR')} $`
      : 'Ventes nettes';

  const garageExpenseHint =
    stats.garageExpenses && stats.garageExpenses > 0
      ? `Dépenses déduites : ${stats.garageExpenses.toLocaleString('fr-FR')} $`
      : 'Factures nettes';

  return (
    <DashboardShell active="rapports">
      <div className="space-y-6" id="rapport-print-area">
        <div className="flex justify-end print:hidden">
          <button type="button" onClick={() => setPreview(true)} className="btn-outline rounded-full">
            Imprimer / Exporter PDF
          </button>
        </div>

        {isLoading ? (
          <div className="py-12 text-center text-brand-muted">Calcul des indicateurs en cours...</div>
        ) : (
          <>
            <div className="grid gap-4 xl:grid-cols-3">
              <StatCard
                title="Revenus Showroom"
                value={`${stats.showroomRevenue.toLocaleString('fr-FR')} $`}
                accent="red"
                subtitle={showroomExpenseHint}
              />
              <StatCard
                title="Revenus Garage"
                value={`${stats.garageRevenue.toLocaleString('fr-FR')} $`}
                accent="blue"
                subtitle={garageExpenseHint}
              />
              <StatCard
                title="Bénéfice net caisse"
                value={`${stats.netProfit.toLocaleString('fr-FR')} $`}
                accent="green"
                subtitle="Entrées − sorties"
              />
            </div>

            <ReportsChart />
          </>
        )}
      </div>
      {preview && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/60 p-4">
          <div className="w-full max-w-[220mm]">
            <div className="mb-3 flex justify-end gap-2 print:hidden">
              <button type="button" className="rounded-full bg-[#F5C400] px-4 py-2 text-sm font-semibold text-[#0C4A8A]" onClick={() => sheetRef.current && downloadElementAsPdf(sheetRef.current, 'rapport-auto-rechange.pdf')}>Télécharger PDF</button>
              <button type="button" className="rounded-full bg-[#082B5C] px-4 py-2 text-sm font-semibold text-white" onClick={() => window.print()}>Imprimer</button>
              <button type="button" className="rounded-full border border-white/40 px-4 py-2 text-sm text-white" onClick={() => setPreview(false)}>Fermer</button>
            </div>
            <A4Frame
              ref={sheetRef}
              kicker="Pilotage"
              title="Rapport"
              reference="CAISSE"
              date={new Date().toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' })}
              siteLine="Synthèse showroom et ateliers"
            >
              <div className="a4-grid">
                <div className="a4-card"><h3>Showroom</h3><p><strong>{stats.showroomRevenue.toLocaleString('fr-FR')} $</strong></p><p className="muted">{showroomExpenseHint}</p></div>
                <div className="a4-card"><h3>Garage</h3><p><strong>{stats.garageRevenue.toLocaleString('fr-FR')} $</strong></p><p className="muted">{garageExpenseHint}</p></div>
              </div>
              <table className="a4-table">
                <thead><tr><th>Indicateur</th><th className="num">Montant</th></tr></thead>
                <tbody>
                  <tr><td>Revenus showroom</td><td className="num">{stats.showroomRevenue.toLocaleString('fr-FR')} $</td></tr>
                  <tr><td>Revenus garage</td><td className="num">{stats.garageRevenue.toLocaleString('fr-FR')} $</td></tr>
                  <tr><td>Dépenses showroom</td><td className="num">{(stats.showroomExpenses || 0).toLocaleString('fr-FR')} $</td></tr>
                  <tr><td>Dépenses garage</td><td className="num">{(stats.garageExpenses || 0).toLocaleString('fr-FR')} $</td></tr>
                </tbody>
              </table>
              <div className="a4-total">
                <div className="a4-row a4-grand"><span>Bénéfice net</span><b>{stats.netProfit.toLocaleString('fr-FR')} $</b></div>
              </div>
              <p className="a4-note">Entrées moins sorties de caisse. Document de synthèse AUTO RECHANGE.</p>
            </A4Frame>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
