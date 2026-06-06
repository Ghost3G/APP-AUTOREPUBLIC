type StatCardProps = {
  title: string;
  value: string;
  subtitle?: string;
  accent?: 'red' | 'green' | 'orange' | 'blue';
};

const accentClasses: Record<NonNullable<StatCardProps['accent']>, string> = {
  red: 'text-red-700 bg-red-50 dark:bg-red-500/15 dark:text-red-400',
  green: 'text-emerald-700 bg-emerald-50 dark:bg-emerald-500/15 dark:text-emerald-400',
  orange: 'text-orange-700 bg-orange-50 dark:bg-orange-500/15 dark:text-orange-400',
  blue: 'text-sky-700 bg-sky-50 dark:bg-sky-500/15 dark:text-sky-400',
};

export default function StatCard({ title, value, subtitle, accent = 'red' }: StatCardProps) {
  return (
    <div className="card-white p-5">
      <div className="flex items-center justify-between gap-4">
        <p className="text-xs uppercase tracking-[0.35em] text-brand-muted">{title}</p>
        {subtitle ? (
          <span className={`rounded-full px-3 py-1 text-xs font-semibold ${accentClasses[accent]}`}>{subtitle}</span>
        ) : null}
      </div>
      <p className="mt-4 text-3xl font-semibold text-brand-heading">{value}</p>
    </div>
  );
}
