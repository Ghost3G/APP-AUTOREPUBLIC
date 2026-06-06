import { Suspense } from 'react';
import DepensesPageClient from './DepensesPageClient';

export default function DepensesPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-brand-muted">Chargement...</div>}>
      <DepensesPageClient />
    </Suspense>
  );
}
