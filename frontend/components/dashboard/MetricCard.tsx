type MetricCardProps = {
  metric: {
    label: string;
    value: string;
    change: string;
    hint: string;
  };
};

export default function MetricCard({ metric }: MetricCardProps) {
  return (
    <article className="card-white p-6">
      <p className="text-sm uppercase tracking-[0.3em] text-brand-muted">{metric.label}</p>
      <p className="mt-4 text-4xl font-semibold text-brand-heading">{metric.value}</p>
      <p className="mt-3 text-sm text-brand-muted">{metric.hint}</p>
      <span className="mt-4 inline-flex rounded-full bg-red-50 px-3 py-1 text-sm font-medium text-red-700 dark:bg-red-500/15 dark:text-red-400">
        {metric.change}
      </span>
    </article>
  );
}
