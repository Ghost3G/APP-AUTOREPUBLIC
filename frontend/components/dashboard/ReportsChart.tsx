'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, TrendingDown, TrendingUp } from 'lucide-react';
import { apiFetch } from '@/src/lib/api';
import { revenueChartData as fallbackChart } from '@/src/lib/constants';
import { useTheme } from '@/src/lib/themeContext';

type ChartPoint = {
  month: string;
  showroom: number;
  garage: number;
  total: number;
};

function formatMoney(value: number, compact = false) {
  if (compact && Math.abs(value) >= 1000) {
    return `${(value / 1000).toLocaleString('fr-FR', { maximumFractionDigits: 1 })}k $`;
  }
  return `${value.toLocaleString('fr-FR')} $`;
}

function ReportsTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: { dataKey: string; value: number; color: string; name: string }[];
  label?: string;
}) {
  if (!active || !payload?.length) return null;

  const showroom = payload.find((p) => p.dataKey === 'showroom')?.value ?? 0;
  const garage = payload.find((p) => p.dataKey === 'garage')?.value ?? 0;
  const total = payload.find((p) => p.dataKey === 'total')?.value ?? showroom + garage;

  return (
    <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3 shadow-card-md">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-brand-muted">{label}</p>
      <div className="space-y-1.5 text-sm">
        <p className="flex items-center justify-between gap-8">
          <span className="flex items-center gap-2 text-brand-muted">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#E31B23]" />
            Showroom
          </span>
          <span className="font-semibold text-brand-heading">{formatMoney(showroom)}</span>
        </p>
        <p className="flex items-center justify-between gap-8">
          <span className="flex items-center gap-2 text-brand-muted">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#374151]" />
            Garage
          </span>
          <span className="font-semibold text-brand-heading">{formatMoney(garage)}</span>
        </p>
        <div className="mt-2 border-t border-brand-border pt-2">
          <p className="flex items-center justify-between gap-8 font-semibold text-brand-red">
            <span className="flex items-center gap-2">
              <span className="h-0.5 w-4 rounded bg-brand-red" />
              Total net
            </span>
            <span>{formatMoney(total)}</span>
          </p>
        </div>
      </div>
    </div>
  );
}

export default function ReportsChart() {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const colors = {
    grid: isDark ? '#2a3040' : '#eef2f0',
    tick: isDark ? '#9CA3AF' : '#6B7280',
    garageBar: isDark ? '#4B5563' : '#374151',
    garageBarHover: isDark ? '#6B7280' : '#1f2937',
    line: '#E31B23',
    cursor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)',
  };

  const [data, setData] = useState<ChartPoint[]>([]);
  const [period, setPeriod] = useState<'12' | '6'>('12');
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<'live' | 'demo'>('demo');

  useEffect(() => {
    apiFetch('dashboard/revenue-chart')
      .then((res) => res.json())
      .then((json) => {
        if (json.data?.length) {
          setData(json.data);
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
        setSource('demo');
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleData = useMemo(
    () => (period === '6' ? data.slice(-6) : data),
    [data, period]
  );

  const periodTotals = useMemo(() => {
    const showroom = visibleData.reduce((s, d) => s + d.showroom, 0);
    const garage = visibleData.reduce((s, d) => s + d.garage, 0);
    return { showroom, garage, general: showroom + garage };
  }, [visibleData]);

  const trend = useMemo(() => {
    if (visibleData.length < 2) return null;
    const last = visibleData[visibleData.length - 1].total;
    const prev = visibleData[visibleData.length - 2].total;
    if (prev === 0) return null;
    return ((last - prev) / prev) * 100;
  }, [visibleData]);

  const bestMonth = useMemo(() => {
    if (!visibleData.length) return null;
    return visibleData.reduce((best, row) => (row.total > best.total ? row : best), visibleData[0]);
  }, [visibleData]);

  return (
    <div className="card-white overflow-hidden print:break-inside-avoid">
      <div className="border-b border-brand-border bg-gradient-to-r from-brand-surface via-brand-surface to-red-50/30 px-6 py-5 dark:to-red-500/5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-red/10 text-brand-red">
                <BarChart3 size={18} />
              </div>
              <div>
                <h2 className="text-lg font-bold text-brand-heading">Performance mensuelle</h2>
                <p className="text-sm text-brand-muted">
                  Entrées nettes Showroom & Garage —{' '}
                  {source === 'live' ? 'données réelles' : 'données de démonstration'}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            {trend !== null && (
              <span
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  trend >= 0
                    ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-400'
                    : 'bg-red-50 text-red-700 dark:bg-red-500/15 dark:text-red-400'
                }`}
              >
                {trend >= 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                {trend >= 0 ? '+' : ''}
                {trend.toFixed(1)}% vs mois préc.
              </span>
            )}
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as '12' | '6')}
              className="rounded-lg border border-brand-border bg-brand-surface px-3 py-2 text-sm font-medium text-brand-heading outline-none focus:border-brand-red"
            >
              <option value="12">12 mois</option>
              <option value="6">6 mois</option>
            </select>
          </div>
        </div>
      </div>

      <div className="px-3 pb-2 pt-5 sm:px-6">
        {loading ? (
          <div className="flex h-[360px] items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-border border-t-brand-red" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={360}>
            <ComposedChart data={visibleData} barGap={4} barCategoryGap="18%" margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={colors.grid} strokeDasharray="4 4" vertical={false} />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fill: colors.tick, fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: colors.tick, fontSize: 11 }}
                tickFormatter={(v) => formatMoney(Number(v), true)}
                width={54}
              />
              <Tooltip content={<ReportsTooltip />} cursor={{ fill: colors.cursor }} />
              <Legend
                verticalAlign="top"
                align="right"
                height={32}
                iconType="square"
                formatter={(value) => <span className="text-sm text-brand-muted">{value}</span>}
              />
              <Bar
                dataKey="showroom"
                name="Showroom"
                fill="#E31B23"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="garage"
                name="Garage"
                fill={colors.garageBar}
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Line
                type="monotone"
                dataKey="total"
                name="Total net"
                stroke={colors.line}
                strokeWidth={2.5}
                dot={{ r: 4, fill: colors.line, strokeWidth: 0 }}
                activeDot={{ r: 6, stroke: isDark ? '#161922' : '#fff', strokeWidth: 2 }}
              />
            </ComposedChart>
          </ResponsiveContainer>
        )}
      </div>

      <div className="grid gap-4 border-t border-brand-border bg-brand-canvas/80 px-6 py-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-muted">Showroom (période)</p>
          <p className="mt-1 text-xl font-bold text-brand-heading">{formatMoney(periodTotals.showroom)}</p>
        </div>
        <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-muted">Garage (période)</p>
          <p className="mt-1 text-xl font-bold text-brand-heading">{formatMoney(periodTotals.garage)}</p>
        </div>
        <div className="rounded-xl border border-brand-red/20 bg-red-50/50 px-4 py-3 dark:bg-red-500/10">
          <p className="text-xs font-medium uppercase tracking-wide text-brand-red">Total net</p>
          <p className="mt-1 text-xl font-bold text-brand-red">{formatMoney(periodTotals.general)}</p>
        </div>
        {bestMonth && (
          <div className="rounded-xl border border-brand-border bg-brand-surface px-4 py-3">
            <p className="text-xs font-medium uppercase tracking-wide text-brand-muted">Meilleur mois</p>
            <p className="mt-1 text-xl font-bold text-brand-heading">{bestMonth.month}</p>
            <p className="mt-0.5 text-xs text-brand-muted">{formatMoney(bestMonth.total)}</p>
          </div>
        )}
      </div>
    </div>
  );
}
