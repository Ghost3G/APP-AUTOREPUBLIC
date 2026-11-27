'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TrendingUp } from 'lucide-react';
import { apiFetch } from '@/src/lib/api';
import { VIEW_SITE_EVENT } from '@/src/lib/sites';
import { revenueChartData as fallbackChart } from '@/src/lib/constants';
import { useUi } from '@/src/lib/i18n/ui';
import { useTheme } from '@/src/lib/themeContext';

type ChartPoint = {
  month: string;
  showroom: number;
  garage: number;
  total: number;
};

type ChartTotals = {
  showroom: number;
  garage: number;
  general: number;
};

function formatMoney(value: number, compact = false) {
  if (compact && value >= 1000) {
    return `${(value / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}k $`;
  }
  return `${value.toLocaleString('fr-FR')} $`;
}

function CustomTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { name: string; value: number; color: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const showroom = payload.find((p) => p.name === 'Showroom')?.value ?? 0;
  const garage = payload.find((p) => p.name === 'Garage')?.value ?? 0;

  return (
    <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3 shadow-card-md">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">{label}</p>
      <div className="space-y-1.5 text-sm">
        <p className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-brand-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-red" />
            Showroom
          </span>
          <span className="font-semibold text-brand-heading">{formatMoney(showroom)}</span>
        </p>
        <p className="flex items-center justify-between gap-6">
          <span className="flex items-center gap-2 text-brand-muted">
            <span className="h-2.5 w-2.5 rounded-full bg-brand-heading" />
            Garage
          </span>
          <span className="font-semibold text-brand-heading">{formatMoney(garage)}</span>
        </p>
        <div className="mt-2 border-t border-brand-border pt-2">
          <p className="flex items-center justify-between gap-6 font-semibold text-brand-red">
            <span>Total</span>
            <span>{formatMoney(showroom + garage)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function RevenueChart() {
  const { resolvedTheme } = useTheme();
  const ui = useUi();
  const isDark = resolvedTheme === 'dark';
  const chartColors = {
    grid: isDark ? '#2a3040' : '#F3F4F6',
    tick: isDark ? '#9CA3AF' : '#6B7280',
    tickMuted: isDark ? '#6B7280' : '#9CA3AF',
    cursor: isDark ? '#374151' : '#E5E7EB',
    garageStroke: isDark ? '#9CA3AF' : '#111827',
    garageGradient: isDark ? '#9CA3AF' : '#111827',
    activeDotStroke: isDark ? '#161922' : '#fff',
  };

  const [data, setData] = useState<ChartPoint[]>([]);
  const [totals, setTotals] = useState<ChartTotals>({ showroom: 0, garage: 0, general: 0 });
  const [period, setPeriod] = useState<'12' | '6'>('12');
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'live' | 'demo'>('demo');

  useEffect(() => {
    const load = () => {
    apiFetch('dashboard/revenue-chart')
      .then((res) => res.json())
      .then((json) => {
        if (json.data?.length) {
          setData(json.data);
          setTotals({
            showroom: json.totals?.showroom ?? 0,
            garage: json.totals?.garage ?? 0,
            general: json.totals?.general ?? 0,
          });
          setSource(json.source === 'live' ? 'live' : 'demo');
        } else {
          throw new Error('empty');
        }
      })
      .catch(() => {
        const fb = fallbackChart;
        setData(
          fb.months.map((month, i) => ({
            month,
            showroom: Math.round(fb.showroom[i] * 1000),
            garage: Math.round(fb.garage[i] * 1000),
            total: Math.round((fb.showroom[i] + fb.garage[i]) * 1000),
          }))
        );
        setTotals({
          showroom: 28500,
          garage: 14000,
          general: 42500,
        });
        setSource('demo');
      })
      .finally(() => setLoading(false));
    };
    load();
    window.addEventListener(VIEW_SITE_EVENT, load);
    return () => window.removeEventListener(VIEW_SITE_EVENT, load);
  }, []);

  const visibleData = useMemo(
    () => (period === '6' ? data.slice(-6) : data),
    [data, period]
  );

  const growth = useMemo(() => {
    if (visibleData.length < 2) return null;
    const last = visibleData[visibleData.length - 1].total;
    const prev = visibleData[visibleData.length - 2].total;
    if (prev === 0) return null;
    return ((last - prev) / prev) * 100;
  }, [visibleData]);

  const periodTotals = useMemo(() => {
    const showroom = visibleData.reduce((s, d) => s + d.showroom, 0);
    const garage = visibleData.reduce((s, d) => s + d.garage, 0);
    return { showroom, garage, general: showroom + garage };
  }, [visibleData]);

  return (
    <div className="card-white overflow-hidden">
      <div className="border-b border-brand-border px-6 py-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-brand-heading">{ui.chartTitle}</h2>
              {growth !== null && (
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    growth >= 0
                      ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                      : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                  }`}
                >
                  <TrendingUp size={12} className={growth < 0 ? 'rotate-180' : ''} />
                  {growth >= 0 ? '+' : ''}
                  {growth.toFixed(1)}%
                </span>
              )}
            </div>
            <p className="mt-1 text-sm text-brand-muted">
              {ui.chartCompare} — {source === 'live' ? ui.liveData : ui.demoData}
            </p>
          </div>
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as '12' | '6')}
            className="rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm font-medium text-brand-heading outline-none focus:border-brand-red"
          >
            <option value="12">{ui.months12}</option>
            <option value="6">{ui.months6}</option>
          </select>
        </div>
      </div>

      <div className="px-2 pb-2 pt-4 sm:px-4">
        {loading ? (
          <div className="flex h-[320px] items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-border border-t-brand-red" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={visibleData} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="showroomGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#E31B23" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#E31B23" stopOpacity={0.02} />
                </linearGradient>
                <linearGradient id="garageGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={chartColors.garageGradient} stopOpacity={0.2} />
                  <stop offset="95%" stopColor={chartColors.garageGradient} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={chartColors.grid} strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: chartColors.tick, fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: chartColors.tickMuted, fontSize: 11 }}
                tickFormatter={(v) => formatMoney(Number(v), true)}
                width={52}
              />
              <Tooltip content={<CustomTooltip />} cursor={{ stroke: chartColors.cursor, strokeWidth: 1 }} />
              <Legend
                verticalAlign="top"
                align="right"
                height={36}
                iconType="circle"
                formatter={(value) => <span className="text-sm text-brand-muted">{value}</span>}
              />
              <Area
                type="monotone"
                dataKey="showroom"
                name="Showroom"
                stroke="#E31B23"
                strokeWidth={2.5}
                fill="url(#showroomGradient)"
                dot={{ r: 3, fill: '#E31B23', strokeWidth: 0 }}
                activeDot={{ r: 6, fill: '#E31B23', stroke: chartColors.activeDotStroke, strokeWidth: 2 }}
              />
              <Area
                type="monotone"
                dataKey="garage"
                name="Garage"
                stroke={chartColors.garageStroke}
                strokeWidth={2.5}
                fill="url(#garageGradient)"
                dot={{ r: 3, fill: chartColors.garageStroke, strokeWidth: 0 }}
                activeDot={{ r: 6, fill: chartColors.garageStroke, stroke: chartColors.activeDotStroke, strokeWidth: 2 }}
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid gap-4 border-t border-brand-border bg-brand-canvas/80 px-6 py-4 sm:grid-cols-3">
        <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-muted">Showroom</p>
          <p className="mt-1 text-xl font-bold text-brand-heading">{formatMoney(periodTotals.showroom)}</p>
          <p className="mt-0.5 text-xs text-brand-muted">Sur la période sélectionnée</p>
        </div>
        <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-muted">Garage</p>
          <p className="mt-1 text-xl font-bold text-brand-heading">{formatMoney(periodTotals.garage)}</p>
          <p className="mt-0.5 text-xs text-brand-muted">Facturation atelier</p>
        </div>
        <div className="rounded-xl border border-brand-red/20 bg-red-50/50 px-4 py-3 dark:bg-red-500/10">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-red">Total général</p>
          <p className="mt-1 text-xl font-bold text-brand-red">{formatMoney(periodTotals.general)}</p>
          <p className="mt-0.5 text-xs text-brand-muted">
            Cumul 12 mois : {formatMoney(totals.general)}
          </p>
        </div>
      </div>
    </div>
  );
}
