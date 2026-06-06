'use client';

import { useState } from 'react';
import { useAuth } from '@/src/lib/authContext';
import { useTheme } from '@/src/lib/themeContext';
import ThemeToggle from '@/components/ui/ThemeToggle';

export default function LoginPage() {
  const { login, error: authError, isLoading } = useAuth();
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email || !password) {
      setError('Email et mot de passe requis');
      return;
    }

    try {
      await login(email, password);
      window.location.assign('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erreur de connexion. Vérifiez vos identifiants.';
      setError(message);
    }
  };

  return (
    <main
      className={`relative flex min-h-screen items-center justify-center px-6 py-12 transition-colors ${
        isDark
          ? 'bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900'
          : 'bg-gradient-to-br from-brand-canvas via-brand-surface to-red-50/30 dark:to-red-950/20'
      }`}
    >
      <div className="absolute right-6 top-6">
        <ThemeToggle showLabel />
      </div>

      <div
        className={`w-full max-w-md rounded-[2rem] border p-10 shadow-2xl backdrop-blur-sm transition-colors ${
          isDark
            ? 'border-white/10 bg-gradient-to-b from-slate-900/90 to-slate-950/90'
            : 'border-brand-border bg-brand-surface shadow-card-md'
        }`}
      >
        <div className="mb-8 space-y-4 text-center">
          <div className="mb-4 flex justify-center">
            <div className={`rounded-xl p-3 shadow-lg ${isDark ? 'bg-white' : 'bg-brand-canvas'}`}>
              <img src="/logo.png" alt="Auto Republic Logo" className="h-20 w-auto object-contain" />
            </div>
          </div>
          <p className={`text-sm uppercase tracking-[0.3em] ${isDark ? 'text-white/60' : 'text-brand-muted'}`}>
            AUTO REPUBLIC MANAGER
          </p>
          <h1 className={`text-4xl font-bold ${isDark ? 'text-white' : 'text-brand-heading'}`}>Connexion</h1>
          <p className={`text-sm ${isDark ? 'text-white/70' : 'text-brand-muted'}`}>
            Accédez à votre dashboard showroom et garage
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className={`mb-2 block text-sm font-medium ${isDark ? 'text-white/80' : 'text-brand-heading'}`}>
              Email ou identifiant
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className={`input-field rounded-xl px-4 py-3 disabled:opacity-50 ${
                isDark ? 'border-white/10 bg-slate-900/50 text-white placeholder-slate-500 focus:border-red-500 focus:ring-1 focus:ring-red-500/30' : ''
              }`}
              placeholder="admin@autorepublic.com"
            />
            <p className={`mt-1.5 text-xs ${isDark ? 'text-white/40' : 'text-brand-muted'}`}>
              Démo : admin@autorepublic.com / password123
            </p>
          </div>

          <div>
            <label className={`mb-2 block text-sm font-medium ${isDark ? 'text-white/80' : 'text-brand-heading'}`}>
              Mot de passe
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className={`input-field rounded-xl px-4 py-3 disabled:opacity-50 ${
                isDark ? 'border-white/10 bg-slate-900/50 text-white placeholder-slate-500 focus:border-red-500 focus:ring-1 focus:ring-red-500/30' : ''
              }`}
              placeholder="••••••••"
            />
          </div>

          {(error || authError) && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-400">
              {error || authError}
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full rounded-xl bg-gradient-to-r from-red-600 to-red-700 px-4 py-3 text-sm font-semibold text-white shadow-lg shadow-red-600/20 transition hover:from-red-500 hover:to-red-600 active:from-red-700 active:to-red-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? 'Connexion en cours...' : 'Se connecter'}
          </button>
        </form>

        <div className={`mt-8 border-t pt-6 ${isDark ? 'border-white/10' : 'border-brand-border'}`}>
          <p className={`text-center text-sm ${isDark ? 'text-white/60' : 'text-brand-muted'}`}>
            Besoin d&apos;aide ? <span className="text-brand-red">Contactez l&apos;administrateur</span>
          </p>
        </div>
      </div>
    </main>
  );
}
