'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useAuth } from '@/src/lib/authContext';
import { useTheme } from '@/src/lib/themeContext';
import {
  localeDateLocale,
  localeDirection,
  translations,
  type Locale,
  type TranslationTree,
} from '@/src/lib/i18n/translations';
import {
  defaultPreferences,
  loadUserPreferences,
  saveUserPreferences,
  type UserPreferences,
} from '@/src/lib/userPreferences';

type LocaleContextType = {
  locale: Locale;
  dir: 'ltr' | 'rtl';
  t: TranslationTree;
  preferences: UserPreferences;
  updatePreferences: (patch: Partial<UserPreferences>, persist?: boolean) => void;
  savePreferences: (override?: UserPreferences) => void;
  dateLocale: string;
};

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

function applyDocumentLocale(locale: Locale) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.lang = locale;
  root.dir = localeDirection(locale);
}

function applyDensity(density: UserPreferences['density']) {
  if (typeof document === 'undefined') return;
  document.body.dataset.density = density;
}

export function LocaleProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { setTheme } = useTheme();
  const [preferences, setPreferences] = useState<UserPreferences>(() =>
    typeof window !== 'undefined' ? loadUserPreferences() : defaultPreferences
  );

  const reloadPreferences = useCallback(() => {
    const loaded = loadUserPreferences(user?.id);
    setPreferences(loaded);
    applyDocumentLocale(loaded.language);
    applyDensity(loaded.density);
    setTheme(loaded.theme);
  }, [user?.id, setTheme]);

  useEffect(() => {
    reloadPreferences();
  }, [reloadPreferences]);

  const updatePreferences = useCallback(
    (patch: Partial<UserPreferences>, persist = false) => {
      setPreferences((prev) => {
        const next = { ...prev, ...patch };
        if (patch.language) applyDocumentLocale(patch.language);
        if (patch.density) applyDensity(patch.density);
        if (patch.theme) setTheme(patch.theme);
        if (persist) saveUserPreferences(next, user?.id);
        return next;
      });
    },
    [setTheme, user?.id]
  );

  const savePreferences = useCallback(
    (override?: UserPreferences) => {
      const next = override ?? preferences;
      saveUserPreferences(next, user?.id);
      setPreferences(next);
      applyDocumentLocale(next.language);
      applyDensity(next.density);
      setTheme(next.theme);
    },
    [preferences, setTheme, user?.id]
  );

  const value = useMemo(
    () => ({
      locale: preferences.language,
      dir: localeDirection(preferences.language),
      t: translations[preferences.language],
      preferences,
      updatePreferences,
      savePreferences,
      dateLocale: localeDateLocale(preferences.language),
    }),
    [preferences, updatePreferences, savePreferences]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) {
    return {
      locale: 'fr' as Locale,
      dir: 'ltr' as const,
      t: translations.fr,
      preferences: defaultPreferences,
      updatePreferences: () => {},
      savePreferences: () => {},
      dateLocale: 'fr-FR',
    };
  }
  return context;
}
