'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="fr">
      <body className="flex min-h-screen items-center justify-center bg-[var(--page-bg)] p-6">
        <div className="card-white max-w-md p-8 text-center">
          <h1 className="text-xl font-bold text-brand-heading">Une erreur est survenue</h1>
          <p className="mt-3 text-sm text-brand-muted">
            {error.message || 'Impossible de charger cette page.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <button type="button" onClick={() => reset()} className="btn-primary">
              Réessayer
            </button>
            <Link href="/dashboard" className="btn-outline">
              Retour au tableau de bord
            </Link>
          </div>
        </div>
      </body>
    </html>
  );
}
