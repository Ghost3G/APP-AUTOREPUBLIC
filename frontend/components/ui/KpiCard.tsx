import type { KpiItem } from '@/src/lib/constants';

const hintColors = {
  green: 'text-emerald-600',
  blue: 'text-blue-600',
  orange: 'text-orange-600',
  red: 'text-brand-red',
  purple: 'text-purple-600',
};

export default function KpiCard({ item }: { item: KpiItem }) {
  const Icon = item.icon;
  return (
    <div className="card-white flex items-start justify-between p-5">
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-brand-muted">{item.label}</p>
        <p className="mt-2 text-3xl font-bold tracking-tight text-brand-heading">{item.value}</p>
        <p className={`mt-1 text-xs font-medium ${hintColors[item.hintColor]}`}>{item.hint}</p>
      </div>
      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${item.iconBg}`}>
        <Icon className={`h-5 w-5 ${item.iconColor}`} strokeWidth={2} />
      </div>
    </div>
  );
}
