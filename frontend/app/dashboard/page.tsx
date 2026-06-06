'use client';
import { apiUrl } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import KpiCard from '@/components/ui/KpiCard';
import RevenueChart from '@/components/dashboard/RevenueChart';
import {
  ActivitiesPanel,
  AlertsPanel,
  RecentVehiclesTable,
  WorkOrdersTable,
} from '@/components/dashboard/DashboardPanels';
import { dashboardKpis as baseKpis, KpiItem } from '@/src/lib/constants';

export default function DashboardPage() {
  const [kpis, setKpis] = useState<KpiItem[]>(baseKpis);
  const [recentVehicles, setRecentVehicles] = useState([]);
  const [recentRepairs, setRecentRepairs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetch(apiUrl('dashboard'))
      .then(res => res.json())
      .then(data => {
        if (data && data.stats) {
          const stats = data.stats;
          const updatedKpis = [...baseKpis];
          
          updatedKpis[0] = { ...updatedKpis[0], value: stats.totalVehiclesShowroom.toString() };
          updatedKpis[1] = { ...updatedKpis[1], value: stats.totalVehiclesGarage.toString() };
          updatedKpis[2] = { ...updatedKpis[2], value: stats.totalRepairs.toString() };
          updatedKpis[3] = { ...updatedKpis[3], value: stats.readyVehicles.toString() };
          updatedKpis[4] = { ...updatedKpis[4], value: stats.unpaidInvoicesCount.toString(), hint: `Total impayé : ${stats.unpaidInvoicesAmount.toLocaleString('fr-FR')} $` };
          updatedKpis[5] = { ...updatedKpis[5], value: `${stats.monthlyRevenue.toLocaleString('fr-FR')} $`, hint: 'Total Entrées' };
          
          setKpis(updatedKpis);
        }
        if (data.recentVehicles) setRecentVehicles(data.recentVehicles);
        if (data.recentRepairs) setRecentRepairs(data.recentRepairs);
        
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  }, []);

  return (
    <DashboardShell active="dashboard">
      <div className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-6">
          {kpis.map((item) => (
            <KpiCard key={item.label} item={item} />
          ))}
        </div>

        <div className="grid gap-6 xl:grid-cols-12">
          <div className="xl:col-span-7">
            <RevenueChart />
          </div>
          <div className="space-y-6 xl:col-span-5">
            <ActivitiesPanel />
            <AlertsPanel />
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
