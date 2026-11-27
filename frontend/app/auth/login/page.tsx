'use client';

import { useState } from 'react';
import { useUi } from '@/src/lib/i18n/ui';
import { useAuth } from '@/src/lib/authContext';
import { useTheme } from '@/src/lib/themeContext';
import ThemeToggle from '@/components/ui/ThemeToggle';

export default function LoginPage() {
  const ui = useUi();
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
      setError(ui.credentialsRequired);
      return;
    }

    try {
      await login(email, password);
      window.location.assign('/dashboard');
    } catch (err) {
      const message = err instanceof Error ? err.message : ui.loginFailed;
      setError(message);
    }
  };

  return (
    <main
      className={`relative flex min-h-screen items-center justify-center px-4 py-8 transition-colors sm:px-6 sm:py-12 ${
        isDark
          ? 'bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900'
          : 'bg-gradient-to-br from-sky-50 via-brand-surface to-amber-100/80'
      }`}
    >
      <div className="absolute right-6 top-6">
        <ThemeToggle showLabel />
      </div>

      <div
        className={`w-full max-w-md rounded-[1.5rem] border p-6 shadow-2xl backdrop-blur-sm transition-colors sm:rounded-[2rem] sm:p-10 ${
          isDark
            ? 'border-white/10 bg-gradient-to-b from-slate-900/90 to-slate-950/90'
            : 'border-brand-border bg-brand-surface shadow-card-md'
        }`}
      >
        <div className="mb-8 space-y-4 text-center">
          <div className="mb-2 flex justify-center">
            <img src="/logo.png" alt="AUTO RECHANGE" className="h-16 w-auto max-w-full object-contain" />
          </div>
          <h1 className={`text-3xl font-bold sm:text-4xl ${isDark ? 'text-white' : 'text-brand-heading'}`}>{ui.signIn}</h1>
          <p className={`text-sm ${isDark ? 'text-white/70' : 'text-brand-muted'}`}>
            {ui.tagline}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className={`mb-2 block text-sm font-medium ${isDark ? 'text-white/80' : 'text-brand-heading'}`}>
              {ui.emailOrId}
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isLoading}
              className={`input-field rounded-xl px-4 py-3 disabled:opacity-50 ${
                isDark ? 'border-white/10 bg-slate-900/50 text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/40' : ''
              }`}
              placeholder="admin@autorepublic.com"
            />
            <p className={`mt-1.5 text-xs ${isDark ? 'text-white/40' : 'text-brand-muted'}`}>
              {ui.demoAccount}
            </p>
          </div>

          <div>
            <label className={`mb-2 block text-sm font-medium ${isDark ? 'text-white/80' : 'text-brand-heading'}`}>
              {ui.password}
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoading}
              className={`input-field rounded-xl px-4 py-3 disabled:opacity-50 ${
                isDark ? 'border-white/10 bg-slate-900/50 text-white placeholder-slate-500 focus:border-amber-400 focus:ring-1 focus:ring-amber-400/40' : ''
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
            className="w-full rounded-xl bg-[#F5C400] px-4 py-3 text-sm font-semibold text-[#0C4A8A] shadow-lg transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? ui.signingIn : ui.signInAction}
          </button>
        </form>

        <div className={`mt-8 border-t pt-6 ${isDark ? 'border-white/10' : 'border-brand-border'}`}>
          <p className={`text-center text-sm ${isDark ? 'text-white/60' : 'text-brand-muted'}`}>
            {ui.needHelp}{' '} <a className={`font-semibold ${isDark ? 'text-[#F5C400]' : 'text-[#0C4A8A]'}`} href="mailto:kinshasa@auto-rechange.com">kinshasa@auto-rechange.com</a>
          </p>
          <p className={`mt-3 text-center text-xs ${isDark ? 'text-white/50' : 'text-brand-muted'}`}>
            Champion · Dunlop · Bridgestone · Aufine · Maxxis · Toyo Tires · Nexen · Goalstar
          </p>
        </div>
      </div>
    </main>
  );
}
