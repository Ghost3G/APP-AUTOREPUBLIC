'use client';

import { apiFetch } from '@/src/lib/api';
import DashboardShell from '@/components/dashboard/Shell';
import { useEffect, useState } from 'react';

type Line = { id: number; at: string; who: string; entity: string; entity_id: string; action: string };

export default function JournalPage() {
  const [rows, setRows] = useState<Line[]>([]);
  useEffect(() => {
    apiFetch('journal').then((r) => r.json()).then(setRows).catch(() => setRows([]));
  }, []);

  return (
    <DashboardShell active="journal" title="Journal" subtitle="Créations et suppressions enregistrées sur le serveur">
      <div className="mb-4">
        <a className="btn-primary inline-block rounded-full px-5 py-3" href="/api/backend/backup">Télécharger la sauvegarde</a>
      </div>
      <section className="card-white overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="table-head text-brand-muted">
            <tr>{['Quand', 'Qui', 'Élément', 'N°', 'Action'].map((h) => <th key={h} className="px-5 py-4 text-left">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id} className="border-b border-brand-border">
                <td className="px-5 py-4">{row.at?.replace('T', ' ').slice(0, 16)}</td>
                <td className="px-5 py-4">{row.who}</td>
                <td className="px-5 py-4">{row.entity}</td>
                <td className="px-5 py-4">{row.entity_id}</td>
                <td className="px-5 py-4">{row.action}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </DashboardShell>
  );
}
