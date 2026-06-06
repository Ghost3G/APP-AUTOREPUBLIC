export default function AnalyticsCard() {
  return (
    <section className="card-surface">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm uppercase tracking-[0.3em] text-brand-muted">Entrée</p>
          <h2 className="mt-2 text-2xl font-semibold text-brand-heading">Performance showroom</h2>
        </div>
        <span className="rounded-full bg-red-50 px-4 py-2 text-sm font-semibold text-red-700 dark:bg-red-500/15 dark:text-red-400">
          +18 % ce mois
        </span>
      </div>
      <div className="mt-8 grid gap-5 sm:grid-cols-2">
        <div className="card-white p-6">
          <p className="text-sm text-brand-muted">Factures impayées</p>
          <p className="mt-3 text-3xl font-semibold text-brand-heading">12</p>
        </div>
        <div className="card-white p-6">
          <p className="text-sm text-brand-muted">Transferts récents</p>
          <p className="mt-3 text-3xl font-semibold text-brand-heading">7</p>
        </div>
      </div>
    </section>
  );
}
