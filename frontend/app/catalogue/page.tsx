'use client';

import BrandLogo from '@/components/ui/BrandLogo';
import { apiFetch } from '@/src/lib/api';
import DashboardShell from '@/components/dashboard/Shell';
import { useEffect, useMemo, useState } from 'react';

type Model = {
  brand: string;
  name: string;
  type: string;
  image?: string;
  specs?: [string, string][];
};

export default function CataloguePage() {
  const [models, setModels] = useState<Model[]>([]);
  const [brand, setBrand] = useState('');
  const [query, setQuery] = useState('');

  useEffect(() => {
    apiFetch('catalog').then((res) => res.json()).then(setModels).catch(() => setModels([]));
  }, []);

  const brands = useMemo(() => Array.from(new Set(models.map((m) => m.brand))).sort(), [models]);
  const visible = models.filter((m) => {
    const text = `${m.brand} ${m.name}`.toLowerCase();
    return (!brand || m.brand === brand) && text.includes(query.toLowerCase());
  });

  return (
    <DashboardShell active="catalogue" title="Catalogue des modèles" subtitle="Photos et fiches des modèles Auto Rechange">
      <div className="mb-5 flex flex-wrap gap-3">
        <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Marque ou modèle" className="input-field rounded-full px-4 py-3" />
        <select value={brand} onChange={(e) => setBrand(e.target.value)} className="input-field rounded-full px-4 py-3">
          <option value="">Toutes les marques</option>
          {brands.map((item) => <option key={item}>{item}</option>)}
        </select>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visible.map((model) => (
          <article key={`${model.brand}-${model.name}`} className="card-white overflow-hidden">
            {model.image ? <img src={model.image} alt={`${model.brand} ${model.name}`} className="h-44 w-full object-cover" /> : null}
            <div className="p-4">
              <p className="flex items-center gap-2 text-xs uppercase tracking-wide text-brand-muted">
                <BrandLogo name={model.brand} size={16} />
                {model.brand} · {model.type}
              </p>
              <h2 className="text-lg font-semibold text-brand-heading">{model.name}</h2>
            </div>
          </article>
        ))}
      </div>
    </DashboardShell>
  );
}
