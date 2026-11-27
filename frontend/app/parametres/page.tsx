'use client';

import { useEffect, useState } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import {
  Globe,
  LayoutPanelLeft,
  Monitor,
  Moon,
  PanelLeft,
  Save,
  Sun,
  User,
} from 'lucide-react';
import { useTheme, type ThemeMode } from '@/src/lib/themeContext';
import { useLocale } from '@/src/lib/localeContext';
import type { Locale } from '@/src/lib/i18n/translations';
import type { Density, DefaultSite } from '@/src/lib/userPreferences';
import { siteLabel } from '@/src/lib/sites';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import { apiFetch } from '@/src/lib/api';
import { useUi } from '@/src/lib/i18n/ui';
import { useAuth } from '@/src/lib/authContext';

const languageOptions: { value: Locale; flag: string }[] = [
  { value: 'fr', flag: '🇫🇷' },
  { value: 'en', flag: '🇬🇧' },
  { value: 'ar', flag: '🇸🇦' },
];

export default function ParametresPage() {
  const { user } = useAuth();
  const ui = useUi();
  const { sites, refresh } = useSiteCatalog();
  const [siteForm, setSiteForm] = useState({ label: '', address: '', phone: '' });
  const [siteError, setSiteError] = useState('');
  const [siteSaving, setSiteSaving] = useState(false);
  const { theme, setTheme, resolvedTheme } = useTheme();
  const { t, locale, preferences, updatePreferences, savePreferences } = useLocale();
  const [draft, setDraft] = useState(preferences);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(preferences);
  }, [preferences]);

  const themeOptions: { value: ThemeMode; label: string; desc: string; icon: typeof Sun }[] = [
    { value: 'light', label: t.settings.themeLight, desc: t.settings.themeLightDesc, icon: Sun },
    { value: 'dark', label: t.settings.themeDark, desc: t.settings.themeDarkDesc, icon: Moon },
    { value: 'system', label: t.settings.themeSystem, desc: t.settings.themeSystemDesc, icon: Monitor },
  ];

  const patch = (partial: Partial<typeof draft>) => {
    setDraft((prev) => ({ ...prev, ...partial }));
  };

  const handleThemePick = (value: ThemeMode) => {
    setTheme(value);
    patch({ theme: value });
  };

  const handleLanguagePick = (language: Locale) => {
    patch({ language });
    updatePreferences({ language }, true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    savePreferences(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const activeThemeLabel = resolvedTheme === 'dark' ? t.settings.themeDark : t.settings.themeLight;

  return (
    <DashboardShell active="parametres">
      <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-6">
        {user && (
          <div className="card-white flex items-start gap-3 p-5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-red/10 text-brand-red">
              <User size={18} />
            </div>
            <div>
              <p className="font-semibold text-brand-heading">{user.name}</p>
              <p className="text-sm text-brand-muted">{user.email}</p>
              <p className="mt-2 text-xs text-brand-muted">{t.settings.profileNote}</p>
            </div>
          </div>
        )}

        {user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
          <div className="card-white space-y-4 p-5">
            <div>
              <p className="font-semibold text-brand-heading">{ui.sitesTitle}</p>
              <p className="text-sm text-brand-muted">{ui.sitesHelp}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <input className="input-field" placeholder={ui.siteName} value={siteForm.label} onChange={(e) => setSiteForm({ ...siteForm, label: e.target.value })} />
              <input className="input-field" placeholder={ui.address} value={siteForm.address} onChange={(e) => setSiteForm({ ...siteForm, address: e.target.value })} />
              <input className="input-field" placeholder={ui.phone} value={siteForm.phone} onChange={(e) => setSiteForm({ ...siteForm, phone: e.target.value })} />
            </div>
            {siteError ? <p className="text-sm text-red-600">{siteError}</p> : null}
            <div className="flex flex-wrap items-center gap-2">
              {sites.map((site) => (
                <span key={site.id} className="rounded-full bg-[var(--table-head)] px-3 py-1 text-xs font-semibold text-brand-heading">{site.label}</span>
              ))}
            </div>
            <button
              type="button"
              disabled={siteSaving}
              className="rounded-full bg-[#F5C400] px-4 py-2 text-sm font-semibold text-[#0C4A8A] disabled:opacity-50"
              onClick={async () => {
                setSiteError('');
                setSiteSaving(true);
                try {
                  const res = await apiFetch('sites', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(siteForm),
                  });
                  const body = await res.json().catch(() => ({}));
                  if (!res.ok) { setSiteError(body.error || 'Enregistrement refusé'); return; }
                  setSiteForm({ label: '', address: '', phone: '' });
                  await refresh();
                } finally {
                  setSiteSaving(false);
                }
              }}
            >
              {siteSaving ? ui.adding : ui.addSite}
            </button>
          </div>
        )}

        {user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
          <div className="card-white flex items-center justify-between gap-3 p-5">
            <div>
              <p className="font-semibold text-brand-heading">{ui.backup}</p>
              <p className="text-sm text-brand-muted">{ui.backupHelp}</p>
            </div>
            <button
              type="button"
              className="rounded-full bg-[#F5C400] px-4 py-2 text-sm font-semibold text-[#0C4A8A]"
              onClick={async () => {
                const res = await apiFetch('backup');
                if (!res.ok) { alert('Sauvegarde refusée'); return; }
                const blob = await res.blob();
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = 'auto-rechange-sauvegarde.json';
                link.click();
                URL.revokeObjectURL(url);
              }}
            >
              {ui.download}
            </button>
          </div>
        )}

        <div className="card-white space-y-4 p-6">
          <div className="flex items-center gap-2">
            <Globe size={18} className="text-brand-red" />
            <div>
              <h3 className="font-semibold text-brand-heading">{t.settings.language}</h3>
              <p className="text-sm text-brand-muted">{t.settings.languageDesc}</p>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {languageOptions.map(({ value, flag }) => {
              const labels = { fr: t.settings.langFr, en: t.settings.langEn, ar: t.settings.langAr };
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => handleLanguagePick(value)}
                  className={`rounded-xl border p-4 text-left transition ${
                    draft.language === value
                      ? 'border-brand-red bg-red-50 dark:bg-red-500/10'
                      : 'border-brand-border bg-brand-surface hover:bg-[var(--hover-subtle)]'
                  }`}
                >
                  <span className="text-2xl">{flag}</span>
                  <p className="mt-2 font-semibold text-brand-heading">{labels[value]}</p>
                  <p className="mt-1 text-xs uppercase text-brand-muted">{value}</p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="card-white space-y-4 p-6">
          <div>
            <h3 className="font-semibold text-brand-heading">{t.settings.appearance}</h3>
            <p className="mt-1 text-sm text-brand-muted">
              {t.settings.activeTheme} : <span className="font-medium text-brand-heading">{activeThemeLabel}</span>
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {themeOptions.map(({ value, label, desc, icon: Icon }) => (
              <button
                key={value}
                type="button"
                onClick={() => handleThemePick(value)}
                className={`rounded-xl border p-4 text-left transition ${
                  theme === value
                    ? 'border-brand-red bg-red-50 dark:bg-red-500/10'
                    : 'border-brand-border bg-brand-surface hover:bg-[var(--hover-subtle)]'
                }`}
              >
                <Icon size={20} className={theme === value ? 'text-brand-red' : 'text-brand-muted'} />
                <p className="mt-2 font-semibold text-brand-heading">{label}</p>
                <p className="mt-1 text-xs text-brand-muted">{desc}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="card-white space-y-5 p-6">
          <div className="flex items-center gap-2">
            <LayoutPanelLeft size={18} className="text-brand-red" />
            <div>
              <h3 className="font-semibold text-brand-heading">{t.settings.personalization}</h3>
              <p className="text-sm text-brand-muted">{t.settings.personalizationDesc}</p>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-brand-heading">{t.settings.density}</p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  { value: 'comfortable' as Density, label: t.settings.densityComfortable, desc: t.settings.densityComfortableDesc },
                  { value: 'compact' as Density, label: t.settings.densityCompact, desc: t.settings.densityCompactDesc },
                ] as const
              ).map(({ value, label, desc }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => patch({ density: value })}
                  className={`rounded-xl border p-4 text-left transition ${
                    draft.density === value
                      ? 'border-brand-red bg-red-50 dark:bg-red-500/10'
                      : 'border-brand-border bg-brand-surface hover:bg-[var(--hover-subtle)]'
                  }`}
                >
                  <p className="font-semibold text-brand-heading">{label}</p>
                  <p className="mt-1 text-xs text-brand-muted">{desc}</p>
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 flex items-center gap-2 text-sm font-medium text-brand-heading">
              <PanelLeft size={16} />
              {t.settings.sidebar}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => patch({ sidebarOpen: true })}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  draft.sidebarOpen
                    ? 'border-brand-red bg-red-50 text-brand-red dark:bg-red-500/10'
                    : 'border-brand-border bg-brand-surface text-brand-muted'
                }`}
              >
                {t.settings.sidebarExpanded}
              </button>
              <button
                type="button"
                onClick={() => patch({ sidebarOpen: false })}
                className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                  !draft.sidebarOpen
                    ? 'border-brand-red bg-red-50 text-brand-red dark:bg-red-500/10'
                    : 'border-brand-border bg-brand-surface text-brand-muted'
                }`}
              >
                {t.settings.sidebarCollapsed}
              </button>
            </div>
          </div>

          <div>
            <p className="mb-2 text-sm font-medium text-brand-heading">{t.settings.defaultSite}</p>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {sites.map((site) => (
                <button
                  key={site.id}
                  type="button"
                  onClick={() => patch({ defaultSite: site.id })}
                  className={`rounded-xl border px-4 py-3 text-sm font-semibold transition ${
                    draft.defaultSite === site.id
                      ? 'border-brand-red bg-red-50 text-brand-red dark:bg-red-500/10'
                      : 'border-brand-border bg-brand-surface text-brand-muted'
                  }`}
                >
                  {siteLabel(site.id, locale, true)}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="card-white space-y-5 p-6">
          <h3 className="font-semibold text-brand-heading">{t.settings.company}</h3>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-heading">{t.settings.companyName}</label>
            <input
              type="text"
              value={draft.companyName}
              onChange={(e) => patch({ companyName: e.target.value })}
              className="input-field"
            />
          </div>

          <p className="text-sm font-medium text-brand-heading">{t.settings.companyLegal}</p>
          <div className="grid gap-4 sm:grid-cols-1">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">{t.settings.rccm}</label>
              <input
                type="text"
                value={draft.rccm}
                onChange={(e) => patch({ rccm: e.target.value })}
                className="input-field font-mono text-sm"
                placeholder="CD/KNG/RCCM/24-B-00915"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">{t.settings.idNat}</label>
              <input
                type="text"
                value={draft.idNat}
                onChange={(e) => patch({ idNat: e.target.value })}
                className="input-field font-mono text-sm"
                placeholder="01-F4300-N56295F"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">{t.settings.impotNumber}</label>
              <input
                type="text"
                value={draft.impotNumber}
                onChange={(e) => patch({ impotNumber: e.target.value })}
                className="input-field font-mono text-sm"
                placeholder="A220513H"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">{t.settings.timezone}</label>
              <select
                value={draft.timezone}
                onChange={(e) => patch({ timezone: e.target.value })}
                className="input-field"
              >
                <option value="Africa/Kinshasa">Africa/Kinshasa (GMT+1)</option>
                <option value="Africa/Lubumbashi">Africa/Lubumbashi (GMT+2)</option>
                <option value="Europe/Paris">Europe/Paris</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">{t.settings.currency}</label>
              <select
                value={draft.currency}
                onChange={(e) => patch({ currency: e.target.value })}
                className="input-field"
              >
                <option value="USD">USD ($)</option>
                <option value="CDF">CDF (FC)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </div>
          </div>

          <label className="flex items-center gap-3 text-sm text-brand-heading">
            <input
              type="checkbox"
              checked={draft.notifications}
              onChange={(e) => patch({ notifications: e.target.checked })}
              className="h-4 w-4 rounded border-brand-border text-brand-red"
            />
            {t.settings.notificationsEnable}
          </label>
        </div>

        <div className="card-white p-6">
          <h3 className="font-semibold text-brand-heading">{t.settings.locations}</h3>
          <div className="mt-4 space-y-3 text-sm text-brand-muted">
            <p>
              <span className="font-medium text-brand-heading">{t.shell.showroom} :</span>{' '}
              {t.settings.showroomAddress}
            </p>
            <p>
              <span className="font-medium text-brand-heading">{t.settings.defaultSiteLimete} :</span>{' '}
              {t.settings.garageLimeteAddress}
            </p>
            <p>
              <span className="font-medium text-brand-heading">{t.settings.defaultSiteGombe} :</span>{' '}
              {t.settings.garageGombeAddress}
            </p>
          </div>
        </div>

        <button type="submit" className="btn-primary">
          <Save size={16} />
          {saved ? t.common.saved : t.settings.saveSettings}
        </button>
      </form>
    </DashboardShell>
  );
}
