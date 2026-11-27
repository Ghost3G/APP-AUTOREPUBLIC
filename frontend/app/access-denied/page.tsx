'use client';

import Link from 'next/link';
import { useAuth } from '@/src/lib/authContext';

export default function AccessDeniedPage() {
  const { user, logout } = useAuth();

  const handleSwitchAccount = async () => {
    await logout();
    window.location.href = '/auth/login';
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-950 via-slate-950 to-slate-900 px-6">
      <div className="max-w-md text-center">
        <div className="text-6xl font-bold text-red-600 mb-4">403</div>
        <h1 className="text-3xl font-bold text-white mb-2">Accès refusé</h1>
        <p className="text-brand-muted mb-4">
          Vous n&apos;avez pas les permissions nécessaires pour accéder à cette page.
        </p>
        {user?.role && (
          <p className="mb-8 text-sm text-white/50">
            Rôle connecté : <span className="font-semibold text-white/70">{user.role}</span>
          </p>
        )}

        <div className="space-y-3">
          <Link
            href="/dashboard"
            className="block rounded-full bg-red-600 px-6 py-3 text-sm font-semibold text-white hover:bg-red-500 transition"
          >
            Retour au dashboard
          </Link>
          <button
            type="button"
            onClick={handleSwitchAccount}
            className="block w-full rounded-full border border-white/10 bg-slate-900/50 px-6 py-3 text-sm font-semibold text-white hover:bg-slate-800/50 transition"
          >
            Se connecter avec un autre compte
          </button>
        </div>
      </div>
    </div>
  );
}
