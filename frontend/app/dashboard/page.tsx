'use client';
import { apiFetch } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import KpiCard from '@/components/ui/KpiCard';
import RevenueChart from '@/components/dashboard/RevenueChart';
import {
  ActivitiesPanel,
  AlertsPanel,
  RecentVehiclesTable,
  WorkOrdersTable,
  type DashboardActivity,
  type DashboardAlert,
} from '@/components/dashboard/DashboardPanels';
import { dashboardKpis as baseKpis, KpiItem } from '@/src/lib/constants';
import { assignedSite, readViewSite, siteLabel, VIEW_SITE_EVENT } from '@/src/lib/sites';
import { useAuth } from '@/src/lib/authContext';
import { useUi } from '@/src/lib/i18n/ui';
import { useLocale } from '@/src/lib/localeContext';

type DashboardPayload = {
  stats?: {
    totalVehiclesShowroom: number;
    totalVehiclesGarage: number;
    totalRepairs: number;
    readyVehicles: number;
    unpaidInvoicesCount: number;
    unpaidInvoicesAmount: number;
    monthlyRevenue: number;
  };
  recentVehicles?: unknown[];
  recentRepairs?: unknown[];
  activities?: DashboardActivity[];
  alerts?: DashboardAlert[];
};

const dashboardCache = new Map<string, DashboardPayload>();

export default function DashboardPage() {
  const { user } = useAuth();
  const { locale } = useLocale();
  const ui = useUi();
  const site = assignedSite(user) || readViewSite();
  const [kpis, setKpis] = useState<KpiItem[]>(baseKpis);
  const [recentVehicles, setRecentVehicles] = useState<unknown[]>([]);
  const [recentRepairs, setRecentRepairs] = useState<unknown[]>([]);
  const [activities, setActivities] = useState<DashboardActivity[]>([]);
  const [alerts, setAlerts] = useState<DashboardAlert[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    const apply = (data: DashboardPayload) => {
      if (data.stats) {
        const stats = data.stats;
        const updatedKpis = [...baseKpis];
        updatedKpis[0] = { ...updatedKpis[0], value: String(stats.totalVehiclesShowroom ?? 0) };
        updatedKpis[1] = { ...updatedKpis[1], value: String(stats.totalVehiclesGarage ?? 0) };
        updatedKpis[2] = { ...updatedKpis[2], value: String(stats.totalRepairs ?? 0) };
        updatedKpis[3] = { ...updatedKpis[3], value: String(stats.readyVehicles ?? 0) };
        updatedKpis[4] = {
          ...updatedKpis[4],
          value: String(stats.unpaidInvoicesCount ?? 0),
          hint: `${ui.unpaidTotal} : ${(stats.unpaidInvoicesAmount || 0).toLocaleString(locale === 'ar' ? 'ar-EG' : locale === 'en' ? 'en-US' : 'fr-FR')} $`,
        };
        updatedKpis[5] = {
          ...updatedKpis[5],
          value: `${(stats.monthlyRevenue || 0).toLocaleString('fr-FR')} $`,
          hint: ui.totalIn,
        };
        setKpis(updatedKpis);
      }
      setRecentVehicles(data.recentVehicles || []);
      setRecentRepairs(data.recentRepairs || []);
      setActivities(data.activities || []);
      setAlerts(data.alerts || []);
    };

    const load = () => {
      const key = assignedSite(user) || readViewSite() || 'all';
      const cached = dashboardCache.get(key);
      if (cached) apply(cached);
      setIsLoading(!cached);
      setRefreshing(Boolean(cached));
      apiFetch('dashboard')
        .then((res) => res.json())
        .then((data: DashboardPayload) => {
          dashboardCache.set(key, data);
          apply(data);
          setIsLoading(false);
          setRefreshing(false);
        })
        .catch((err) => {
          console.error(err);
          setIsLoading(false);
          setRefreshing(false);
        });
    };
    load();
    window.addEventListener(VIEW_SITE_EVENT, load);
    return () => window.removeEventListener(VIEW_SITE_EVENT, load);
  }, [user?.id, locale, ui.unpaidTotal, ui.totalIn]);

  return (
    <DashboardShell active="dashboard" subtitle={site ? siteLabel(site, locale, true) : undefined}>
      <div className={`space-y-6 transition-opacity duration-150 ${isLoading || refreshing ? 'opacity-70' : 'opacity-100'}`}>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {kpis.map((item, index) => {
            const labels = [ui.kpiShowroom, ui.kpiGarage, ui.kpiRepairs, ui.kpiReady, ui.kpiUnpaid, ui.kpiRevenue];
            const hints = [ui.available, ui.inProgress, ui.workOrderHint, ui.toDeliver];
            return <KpiCard key={labels[index] || item.label} item={{ ...item, label: labels[index] || item.label, hint: index < 4 ? hints[index] : item.hint }} />;
          })}
        </div>

        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <RevenueChart />
          </div>
          <div className="space-y-6 xl:col-span-5">
            <ActivitiesPanel activities={activities} />
            <AlertsPanel alerts={alerts} />
          </div>
        </div>

        <div className="grid gap-6 xl:grid-cols-2">
          <RecentVehiclesTable vehicles={recentVehicles} />
          <WorkOrdersTable repairs={recentRepairs} />
        </div>
      </div>
    </DashboardShell>
  );
}
