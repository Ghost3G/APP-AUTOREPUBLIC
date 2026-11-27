import type { ThemeMode } from '@/src/lib/themeContext';
import { isLocale, type Locale } from '@/src/lib/i18n/translations';
import { normalizeDefaultSite } from '@/src/lib/sites';
import { OFFICIAL_COMPANY } from '@/src/lib/company';

export type Density = 'comfortable' | 'compact';
export type DefaultSite = string;

export type UserPreferences = {
  language: Locale;
  density: Density;
  sidebarOpen: boolean;
  defaultSite: DefaultSite;
  companyName: string;
  rccm: string;
  idNat: string;
  impotNumber: string;
  timezone: string;
  currency: string;
  notifications: boolean;
  theme: ThemeMode;
};

export const defaultPreferences: UserPreferences = {
  language: 'fr',
  density: 'comfortable',
  sidebarOpen: true,
  defaultSite: 'showroom',
  companyName: OFFICIAL_COMPANY.companyName,
  rccm: OFFICIAL_COMPANY.rccm,
  idNat: OFFICIAL_COMPANY.idNat,
  impotNumber: OFFICIAL_COMPANY.impotNumber,
  timezone: 'Africa/Kinshasa',
  currency: 'USD',
  notifications: true,
  theme: 'light',
};

const LEGACY_APP_SETTINGS_KEY = 'ar_app_settings';
const LOCALE_KEY = 'ar_locale';
const GUEST_PREFS_KEY = 'ar_guest_prefs';

function prefsStorageKey(userId?: number | null): string {
  if (userId) return `ar_user_prefs_${userId}`;
  return GUEST_PREFS_KEY;
}

function normalizePreferences(raw: Partial<UserPreferences>): UserPreferences {
  return {
    ...defaultPreferences,
    ...raw,
    language: isLocale(String(raw.language ?? '')) ? (raw.language as Locale) : defaultPreferences.language,
    density: raw.density === 'compact' ? 'compact' : 'comfortable',
    sidebarOpen: raw.sidebarOpen !== false,
    defaultSite: normalizeDefaultSite(String(raw.defaultSite ?? '')),
    companyName: !raw.companyName?.trim() || raw.companyName.trim() === 'AUTO REPUBLIC' ? defaultPreferences.companyName : raw.companyName.trim(),
    rccm: !raw.rccm?.trim() || raw.rccm.trim() === 'CD/KNG/RCCM/24-B-00915' ? defaultPreferences.rccm : raw.rccm.trim(),
    idNat: !raw.idNat?.trim() || raw.idNat.trim() === '01-F4300-N56295F' ? defaultPreferences.idNat : raw.idNat.trim(),
    impotNumber: !raw.impotNumber?.trim() || raw.impotNumber.trim() === 'A220513H' ? defaultPreferences.impotNumber : raw.impotNumber.trim(),
    theme:
      raw.theme === 'dark' || raw.theme === 'system' || raw.theme === 'light'
        ? raw.theme
        : defaultPreferences.theme,
  };
}

function readLegacyAppSettings(): Partial<UserPreferences> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem(LEGACY_APP_SETTINGS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return {
      companyName: parsed.companyName,
      rccm: parsed.rccm,
      idNat: parsed.idNat,
      impotNumber: parsed.impotNumber,
      timezone: parsed.timezone,
      currency: parsed.currency,
      notifications: parsed.notifications,
    };
  } catch {
    return {};
  }
}

export function loadUserPreferences(userId?: number | null): UserPreferences {
  if (typeof window === 'undefined') return defaultPreferences;

  const key = prefsStorageKey(userId);
  const raw = localStorage.getItem(key);
  let parsed: Partial<UserPreferences> = {};

  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = {};
    }
  } else if (!userId) {
    parsed = readLegacyAppSettings();
  }

  const storedLocale = localStorage.getItem(LOCALE_KEY);
  if (storedLocale && isLocale(storedLocale)) {
    parsed.language = storedLocale;
  }

  const storedTheme = localStorage.getItem('ar_theme');
  if (storedTheme === 'light' || storedTheme === 'dark' || storedTheme === 'system') {
    parsed.theme = parsed.theme ?? storedTheme;
  }

  return normalizePreferences(parsed);
}

export function saveUserPreferences(prefs: UserPreferences, userId?: number | null): void {
  if (typeof window === 'undefined') return;
  const normalized = normalizePreferences(prefs);
  localStorage.setItem(prefsStorageKey(userId), JSON.stringify(normalized));
  localStorage.setItem(LOCALE_KEY, normalized.language);
  localStorage.setItem('ar_theme', normalized.theme);

  // Compatibilité modules existants (factures, etc.)
  localStorage.setItem(
    LEGACY_APP_SETTINGS_KEY,
    JSON.stringify({
      companyName: normalized.companyName,
      rccm: normalized.rccm,
      idNat: normalized.idNat,
      impotNumber: normalized.impotNumber,
      timezone: normalized.timezone,
      currency: normalized.currency,
      notifications: normalized.notifications,
    })
  );
}

export function readQuickLocale(): Locale {
  if (typeof window === 'undefined') return 'fr';
  const stored = localStorage.getItem(LOCALE_KEY);
  return stored && isLocale(stored) ? stored : 'fr';
}
