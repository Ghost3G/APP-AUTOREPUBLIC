'use client';

import { apiFetch } from '@/src/lib/api';
import { useAuth } from '@/src/lib/authContext';
import { BRANCHES } from '@/src/lib/brand';
import { rememberSites, SITES, SITE_IDS } from '@/src/lib/sites';
import { createContext, useContext, useEffect, useState } from 'react';

export type SiteOption = {
  id: string;
  label: string;
  address: string;
  phone: string;
  kind: string;
};

const FALLBACK: SiteOption[] = SITE_IDS.map((id) => {
  const meta = SITES[id];
  const branch = BRANCHES.find((item) => item.name === meta.shortLabel.fr);
  return {
    id,
    label: meta.shortLabel.fr,
    address: branch?.address || meta.address.fr,
    phone: branch?.phone || '',
    kind: id === 'showroom' ? 'showroom' : 'garage',
  };
});

type Catalog = {
  sites: SiteOption[];
  refresh: () => Promise<void>;
};

const SiteCatalogContext = createContext<Catalog>({
  sites: FALLBACK,
  refresh: async () => {},
});

export function SiteCatalogProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  const [sites, setSites] = useState<SiteOption[]>(FALLBACK);

  const refresh = async () => {
    const res = await apiFetch('sites');
    if (!res.ok) return;
    const rows = await res.json().catch(() => null);
    if (!Array.isArray(rows) || !rows.length) return;
    const next = rows.map((row) => ({
      id: String(row.id),
      label: String(row.label || row.id),
      address: String(row.address || ''),
      phone: String(row.phone || ''),
      kind: String(row.kind || 'garage'),
    }));
    rememberSites(next);
    setSites(next);
  };

  useEffect(() => {
    if (!user) return;
    refresh().catch(() => {});
  }, [user?.email]);

  return <SiteCatalogContext.Provider value={{ sites, refresh }}>{children}</SiteCatalogContext.Provider>;
}

export function useSiteCatalog() {
  return useContext(SiteCatalogContext);
}
