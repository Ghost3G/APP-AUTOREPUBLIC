'use client';

import { useEffect, useState } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import { Save, Sun, Moon, Monitor } from 'lucide-react';
import { useTheme, type ThemeMode } from '@/src/lib/themeContext';

type AppSettings = {
  companyName: string;
  timezone: string;
  currency: string;
  notifications: boolean;
};

const STORAGE_KEY = 'ar_app_settings';

const defaults: AppSettings = {
  companyName: 'AUTO REPUBLIC',
  timezone: 'Africa/Kinshasa',
  currency: 'USD',
  notifications: true,
};

const themeOptions: { value: ThemeMode; label: string; icon: typeof Sun; desc: string }[] = [
  { value: 'light', label: 'Clair', icon: Sun, desc: 'Interface lumineuse' },
  { value: 'dark', label: 'Sombre', icon: Moon, desc: 'Confort visuel faible luminosité' },
  { value: 'system', label: 'Système', icon: Monitor, desc: 'Suit les préférences de l\'appareil' },
];

export default function ParametresPage() {
  const { theme, setTheme, resolvedTheme } = useTheme();
  const [settings, setSettings] = useState<AppSettings>(defaults);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      try {
        setSettings({ ...defaults, ...JSON.parse(raw) });
      } catch {
        // ignore invalid stored settings
      }
    }
  }, []);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <DashboardShell active="parametres">
      <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-6">
        <div className="card-white space-y-4 p-6">
          <div>
            <h3 className="font-semibold text-brand-heading">Apparence</h3>
            <p className="mt-1 text-sm text-brand-muted">
              Mode actif : <span className="font-medium capitalize text-brand-heading">{resolvedTheme === 'dark' ? 'Sombre' : 'Clair'}</span>
            </p>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            {themeOptions.map(({ value, label, icon: Icon, desc }) => (
              <button
                key={value}
                type="button"
                onClick={() => setTheme(value)}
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
          <div>
            <label className="mb-1.5 block text-sm font-medium text-brand-heading">Nom de l&apos;entreprise</label>
            <input
              type="text"
              value={settings.companyName}
              onChange={(e) => setSettings((s) => ({ ...s, companyName: e.target.value }))}
              className="input-field"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">Fuseau horaire</label>
              <select
                value={settings.timezone}
                onChange={(e) => setSettings((s) => ({ ...s, timezone: e.target.value }))}
                className="input-field"
              >
                <option value="Africa/Kinshasa">Africa/Kinshasa (GMT+1)</option>
                <option value="Africa/Lubumbashi">Africa/Lubumbashi (GMT+2)</option>
                <option value="Europe/Paris">Europe/Paris</option>
              </select>
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-medium text-brand-heading">Devise</label>
              <select
                value={settings.currency}
                onChange={(e) => setSettings((s) => ({ ...s, currency: e.target.value }))}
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
              checked={settings.notifications}
              onChange={(e) => setSettings((s) => ({ ...s, notifications: e.target.checked }))}
              className="h-4 w-4 rounded border-brand-border text-brand-red"
            />
            Activer les notifications
          </label>
        </div>

        <div className="card-white p-6">
          <h3 className="font-semibold text-brand-heading">Sites</h3>
          <div className="mt-4 space-y-3 text-sm text-brand-muted">
            <p><span className="font-medium text-brand-heading">Showroom :</span> 123 Av. Commandement, Gombe, Kinshasa</p>
            <p><span className="font-medium text-brand-heading">Garage :</span> 456 Av. By Pass, Limete, Kinshasa</p>
          </div>
        </div>

        <button type="submit" className="btn-primary">
          <Save size={16} />
          {saved ? 'Enregistré !' : 'Enregistrer les paramètres'}
        </button>
      </form>
    </DashboardShell>
  );
}
