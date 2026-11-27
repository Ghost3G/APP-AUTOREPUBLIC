import type { Locale } from '@/src/lib/i18n/translations';

export const SITE_IDS = ['showroom', 'garage_limete', 'garage_gombe', 'garage_lubumbashi', 'garage_kolwezi'] as const;
export type SiteId = (typeof SITE_IDS)[number];
export type GarageSiteId = Exclude<SiteId, 'showroom'>;
export type DefaultSite = SiteId;

export const GARAGE_SITES: GarageSiteId[] = ['garage_limete', 'garage_gombe', 'garage_lubumbashi', 'garage_kolwezi'];
export const DEFAULT_GARAGE_SITE: GarageSiteId = 'garage_limete';

export type SiteMeta = {
  id: SiteId;
  slug: string;
  path: string;
  shortLabel: Record<Locale, string>;
  fullLabel: Record<Locale, string>;
  address: Record<Locale, string>;
};

export const SITES: Record<SiteId, SiteMeta> = {
  showroom: {
    id: 'showroom',
    slug: 'showroom',
    path: '/showroom',
    shortLabel: { fr: 'Gombe', en: 'Gombe', ar: 'Gombe' },
    fullLabel: { fr: 'Gombe', en: 'Gombe', ar: 'Gombe' },
    address: {
      fr: '835, Av. du Marché, Gombe, Kinshasa',
      en: '835, Av. du Marché, Gombe, Kinshasa',
      ar: '835, Av. du Marché, Gombe, Kinshasa',
    },
  },
  garage_limete: {
    id: 'garage_limete',
    slug: 'limete',
    path: '/garage/limete',
    shortLabel: { fr: 'Limete', en: 'Limete', ar: 'Limété' },
    fullLabel: { fr: 'Limete', en: 'Limete', ar: 'Limété' },
    address: {
      fr: '740, 14e Rue, Limete, Kinshasa',
      en: '740, 14th Street, Limete, Kinshasa',
      ar: '740, 14e Rue, Limete, Kinshasa',
    },
  },
  garage_gombe: {
    id: 'garage_gombe',
    slug: 'gombe',
    path: '/garage/gombe',
    shortLabel: { fr: 'Kimpwanza', en: 'Kimpwanza', ar: 'Kimpwanza' },
    fullLabel: { fr: 'Kimpwanza', en: 'Kimpwanza', ar: 'Kimpwanza' },
    address: {
      fr: '95, Av. de la Victoire, Kimpwanza, Kinshasa',
      en: '95, Victoire Ave, Kimpwanza, Kinshasa',
      ar: '95, Av. de la Victoire, Kimpwanza, Kinshasa',
    },
  },
  garage_lubumbashi: {
    id: 'garage_lubumbashi',
    slug: 'lubumbashi',
    path: '/garage/lubumbashi',
    shortLabel: { fr: 'Lubumbashi', en: 'Lubumbashi', ar: 'Lubumbashi' },
    fullLabel: { fr: 'Lubumbashi', en: 'Lubumbashi', ar: 'Lubumbashi' },
    address: {
      fr: 'Av. Mzee Laurent-Désiré Kabila 20, Lubumbashi',
      en: 'Av. Mzee Laurent-Désiré Kabila 20, Lubumbashi',
      ar: 'Av. Mzee Laurent-Désiré Kabila 20, Lubumbashi',
    },
  },
  garage_kolwezi: {
    id: 'garage_kolwezi',
    slug: 'kolwezi',
    path: '/garage/kolwezi',
    shortLabel: { fr: 'Kolwezi', en: 'Kolwezi', ar: 'Kolwezi' },
    fullLabel: { fr: 'Kolwezi', en: 'Kolwezi', ar: 'Kolwezi' },
    address: {
      fr: 'Av. Mzee Laurent-Désiré Kabila 2259, Kolwezi',
      en: 'Av. Mzee Laurent-Désiré Kabila 2259, Kolwezi',
      ar: 'Av. Mzee Laurent-Désiré Kabila 2259, Kolwezi',
    },
  },
};

const dynamicSites = new Map<string, { label: string; address: string; phone: string }>();

export function rememberSites(rows: { id: string; label: string; address?: string; phone?: string }[]) {
  dynamicSites.clear();
  for (const row of rows) {
    dynamicSites.set(row.id, { label: row.label, address: row.address || '', phone: row.phone || '' });
  }
}

function isDynamicSite(value: string) {
  return dynamicSites.has(value) || /^site_[a-z0-9_]{1,40}$/.test(value);
}

export function canonicalSite(value: string | null | undefined): string | null {
  const v = String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
  if (!v || v === 'tous' || v === 'all') return null;
  if ((SITE_IDS as readonly string[]).includes(v) || isDynamicSite(v)) return v;
  if (v.includes('lubumbashi')) return 'garage_lubumbashi';
  if (v.includes('kolwezi')) return 'garage_kolwezi';
  if (v.includes('limete')) return 'garage_limete';
  if (v.includes('kimpwanza')) return 'garage_gombe';
  if (v.includes('garage') && v.includes('gombe')) return 'garage_gombe';
  if (v.includes('showroom') || v === 'gombe') return 'showroom';
  if (v === 'garage') return 'garage_limete';
  return null;
}

export const VIEW_SITE_KEY = 'ar-view-site';
export const VIEW_SITE_EVENT = 'ar-view-site-changed';

export function readViewSite(): string | null {
  if (typeof window === 'undefined') return null;
  return canonicalSite(localStorage.getItem(VIEW_SITE_KEY));
}

export function writeViewSite(site: string) {
  localStorage.setItem(VIEW_SITE_KEY, site);
  window.dispatchEvent(new Event(VIEW_SITE_EVENT));
}

export function isGlobalRole(role: string | null | undefined): boolean {
  const normalized = String(role || '').toUpperCase();
  return normalized === 'ADMIN' || normalized === 'SUPER_ADMIN';
}

export function assignedSite(user: { role?: string; site_affectation?: string } | null | undefined): string | null {
  if (!user || isGlobalRole(user.role)) return null;
  return canonicalSite(user.site_affectation);
}

export function isSiteId(value: string): value is SiteId {
  return (SITE_IDS as readonly string[]).includes(value);
}

export function isGarageSiteId(value: string): value is GarageSiteId {
  return isSiteId(value) && value !== 'showroom';
}

/** Ancien identifiant « garage » → Limete par défaut */
export function normalizeExpenseSite(value: string | null | undefined): string | null {
  if (!value) return null;
  if (value === 'garage') return 'garage_limete';
  return canonicalSite(value);
}

export function normalizeDefaultSite(value: string | null | undefined): string {
  if (value === 'garage') return 'garage_limete';
  const site = canonicalSite(value);
  return site || 'showroom';
}

export function sitePath(id: SiteId): string {
  return SITES[id].path;
}

export function siteLabel(id: string, locale: Locale, full = false): string {
  const meta = (SITES as Record<string, SiteMeta | undefined>)[id];
  if (meta) return full ? meta.fullLabel[locale] : meta.shortLabel[locale];
  return dynamicSites.get(id)?.label || id;
}

export function siteAddress(id: string, locale: Locale): string {
  const meta = (SITES as Record<string, SiteMeta | undefined>)[id];
  if (meta) return meta.address[locale];
  return dynamicSites.get(id)?.address || '';
}

export function sitePhone(id: string): string {
  return dynamicSites.get(id)?.phone || '';
}

export function detectSiteFromPath(pathname: string): SiteId | null {
  if (pathname.startsWith('/showroom')) return 'showroom';
  if (pathname.startsWith('/garage/lubumbashi')) return 'garage_lubumbashi';
  if (pathname.startsWith('/garage/kolwezi')) return 'garage_kolwezi';
  if (pathname.startsWith('/garage/gombe')) return 'garage_gombe';
  if (pathname.startsWith('/garage/limete') || pathname === '/garage') return 'garage_limete';
  return null;
}

export function garageSiteFromSlug(slug: string): GarageSiteId | null {
  if (slug === 'limete') return 'garage_limete';
  if (slug === 'gombe') return 'garage_gombe';
  if (slug === 'lubumbashi') return 'garage_lubumbashi';
  if (slug === 'kolwezi') return 'garage_kolwezi';
  return null;
}
