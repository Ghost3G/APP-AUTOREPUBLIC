'use client';

import { Moon, Sun } from 'lucide-react';
import { useUi } from '@/src/lib/i18n/ui';
import { useTheme } from '@/src/lib/themeContext';

type Props = {
  className?: string;
  showLabel?: boolean;
};

export default function ThemeToggle({ className = '', showLabel = false }: Props) {
  const ui = useUi();
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)] ${className}`}
      aria-label={isDark ? ui.enableLight : ui.enableDark}
      title={isDark ? ui.lightMode : ui.darkMode}
    >
      {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
      {showLabel && <span className="text-sm font-medium">{isDark ? ui.light : ui.dark}</span>}
    </button>
  );
}
