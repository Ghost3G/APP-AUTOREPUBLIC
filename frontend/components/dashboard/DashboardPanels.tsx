'use client';

import Link from 'next/link';
import {
  Car,
  CreditCard,
  Package,
  ArrowRightLeft,
  AlertTriangle,
  MoreHorizontal,
  Eye,
} from 'lucide-react';
import StatusBadge from '@/components/ui/StatusBadge';
import { useStatusLabel, useUi } from '@/src/lib/i18n/ui';

const activityIcons: Record<string, typeof Car> = {
  sale: Car,
  payment: CreditCard,
  vehicle: Car,
  work: Package,
  transfer: ArrowRightLeft,
};

const alertColors: Record<string, string> = {
  orange: 'text-orange-600 bg-orange-50 dark:bg-orange-500/15 dark:text-orange-400',
  red: 'text-brand-red bg-red-50 dark:bg-red-500/15',
  blue: 'text-blue-600 bg-blue-50 dark:bg-blue-500/15 dark:text-blue-400',
  green: 'text-emerald-600 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400',
};

export type DashboardActivity = {
  id: string;
  time: string;
  message: string;
  type: string;
};

export type DashboardAlert = {
  id: string;
  message: string;
  severity: keyof typeof alertColors;
  href?: string;
};

export function ActivitiesPanel({ activities = [] }: { activities?: DashboardActivity[] }) {
  const ui = useUi();
  return (
    <div className="card-white p-5">
      <h3 className="text-base font-bold text-brand-heading">{ui.recentActivity}</h3>
      {activities.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">{ui.noActivity}</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {activities.map((item) => {
            const Icon = activityIcons[item.type] ?? Car;
            return (
              <li key={item.id} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--table-head)]">
                  <Icon size={16} className="text-brand-muted" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm text-brand-heading">{item.message}</p>
                  <p className="mt-0.5 text-xs text-brand-muted">{item.time}</p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      <Link href="/showroom" className="mt-4 inline-block text-sm font-semibold text-brand-red hover:underline">
        {ui.seeShowroom}
      </Link>
    </div>
  );
}

export function AlertsPanel({ alerts = [] }: { alerts?: DashboardAlert[] }) {
  const ui = useUi();
  return (
    <div className="card-white p-5">
      <h3 className="text-base font-bold text-brand-heading">{ui.alerts}</h3>
      {alerts.length === 0 ? (
        <p className="mt-4 text-sm text-brand-muted">{ui.noAlerts}</p>
      ) : (
        <ul className="mt-4 space-y-3">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-brand-border px-3 py-2.5"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`flex h-8 w-8 items-center justify-center rounded-full ${alertColors[alert.severity] ?? alertColors.orange}`}
                >
                  <AlertTriangle size={14} />
                </span>
                <span className="text-sm text-brand-heading">{alert.message}</span>
              </div>
              <Link href={alert.href || '/dashboard'} className="shrink-0 text-xs font-semibold text-brand-red hover:underline">
                {ui.see} &gt;
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function RecentVehiclesTable({ vehicles = [] }: { vehicles?: any[] }) {
  const ui = useUi();
  if (!vehicles || vehicles.length === 0) {
    return (
      <div className="card-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
          <h3 className="font-bold text-brand-heading">{ui.recentVehicles}</h3>
          <Link href="/showroom" className="text-sm font-semibold text-brand-red hover:underline">
            {ui.seeAll} &gt;
          </Link>
        </div>
        <div className="p-8 text-center text-sm text-brand-muted">{ui.noRecentVehicle}</div>
      </div>
    );
  }

  return (
    <div className="card-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
        <h3 className="font-bold text-brand-heading">{ui.recentVehicles}</h3>
        <Link href="/showroom" className="text-sm font-semibold text-brand-red hover:underline">
          {ui.seeAll} &gt;
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="table-head">
            <tr>
              {['Véhicule', 'Année', 'Kilométrage', 'Prix de vente', 'Statut', ''].map((h) => (
                <th key={h} className="table-th">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {vehicles.map((v) => (
              <tr key={v.id} className="table-row-hover">
                <td className="table-td">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-14 items-center justify-center rounded-md bg-[var(--table-head)] text-[10px] font-bold text-brand-muted">
                      IMG
                    </div>
                    <span className="font-semibold">{v.brand} {v.model}</span>
                  </div>
                </td>
                <td className="table-td">{v.year}</td>
                <td className="table-td">{v.mileage}</td>
                <td className="table-td font-semibold text-brand-red">{v.salePrice} $</td>
                <td className="table-td">
                  <StatusBadge status={v.status} />
                </td>
                <td className="table-td">
                  <Link href="/showroom" className="inline-block rounded-lg p-1.5 text-brand-muted transition hover:bg-[var(--hover-subtle)]">
                    <MoreHorizontal size={18} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function WorkOrdersTable({ repairs = [] }: { repairs?: any[] }) {
  const ui = useUi();
  if (!repairs || repairs.length === 0) {
    return (
      <div className="card-white overflow-hidden">
        <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
          <h3 className="font-bold text-brand-heading">{ui.workOrders}</h3>
          <Link href="/garage/limete" className="text-sm font-semibold text-brand-red hover:underline">
            {ui.seeAll} &gt;
          </Link>
        </div>
        <div className="p-8 text-center text-sm text-brand-muted">{ui.noRecentRepair}</div>
      </div>
    );
  }

  return (
    <div className="card-white overflow-hidden">
      <div className="flex items-center justify-between border-b border-brand-border px-5 py-4">
        <h3 className="font-bold text-brand-heading">{ui.workOrders}</h3>
        <Link href="/garage/limete" className="text-sm font-semibold text-brand-red hover:underline">
          {ui.seeAll} &gt;
        </Link>
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full">
          <thead className="table-head">
            <tr>
              {['N° OT', 'Véhicule', 'Client', 'Employé', 'Statut', ''].map((h) => (
                <th key={h} className="table-th">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-border">
            {repairs.map((o) => (
              <tr key={o.id} className="table-row-hover">
                <td className="table-td font-medium">{o.reference}</td>
                <td className="table-td">{o.vehicle}</td>
                <td className="table-td">{o.client}</td>
                <td className="table-td">{o.technician}</td>
                <td className="table-td">
                  <StatusBadge status={o.status} />
                </td>
                <td className="table-td">
                  <Link href="/garage/limete" className="inline-block rounded-lg p-1.5 text-brand-muted transition hover:bg-[var(--hover-subtle)]">
                    <Eye size={18} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
