'use client';

import { Moon, Sun } from 'lucide-react';
import { useTheme } from '@/src/lib/themeContext';

type Props = {
  className?: string;
  showLabel?: boolean;
};

export default function ThemeToggle({ className = '', showLabel = false }: Props) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className={`inline-flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)] ${className}`}
      aria-label={isDark ? 'Activer le mode clair' : 'Activer le mode sombre'}
      title={isDark ? 'Mode clair' : 'Mode sombre'}
    >
      {isDark ? <Sun size={18} className="text-amber-400" /> : <Moon size={18} />}
      {showLabel && <span className="text-sm font-medium">{isDark ? 'Clair' : 'Sombre'}</span>}
    </button>
  );
}
