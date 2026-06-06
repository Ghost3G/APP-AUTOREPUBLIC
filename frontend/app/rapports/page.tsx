'use client';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import ReportsChart from '@/components/dashboard/ReportsChart';
import StatCard from '@/components/ui/StatCard';
import { apiUrl } from '@/src/lib/api';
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

  useEffect(() => {
    fetch(apiUrl('stats'))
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
          <button type="button" onClick={() => window.print()} className="btn-outline rounded-full">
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
    </DashboardShell>
  );
}
