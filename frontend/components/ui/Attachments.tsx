'use client';

import { useUi } from '@/src/lib/i18n/ui';
import { apiFetch } from '@/src/lib/api';
import { useEffect, useState } from 'react';

type FileRow = { id: number; name: string; path: string };

export default function Attachments({ entity, entityId }: { entity: string; entityId: string | number }) {
  const ui = useUi();
  const [rows, setRows] = useState<FileRow[]>([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    apiFetch(`attachments?entity=${encodeURIComponent(entity)}&entity_id=${encodeURIComponent(String(entityId))}`)
      .then((res) => res.json())
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch(() => setRows([]));
  };

  useEffect(() => { load(); }, [entity, entityId]);

  const upload = async (file: File | undefined) => {
    if (!file) return;
    if (file.size > 3_000_000) {
      alert('Fichier trop lourd (3 Mo maximum).');
      return;
    }
    setBusy(true);
    const bytes = new Uint8Array(await file.arrayBuffer());
    let binary = '';
    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
    const res = await apiFetch('attachments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ entity, entity_id: String(entityId), name: file.name, mime: file.type, fileContent: btoa(binary) }),
    });
    setBusy(false);
    if (!res.ok) {
      alert('Envoi impossible');
      return;
    }
    load();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-brand-heading">Pièces jointes</p>
        <label className="btn-outline cursor-pointer rounded-full px-3 py-1.5 text-xs">
          {busy ? 'Envoi…' : 'Ajouter une photo ou un PDF'}
          <input type="file" accept="image/*,.pdf" className="hidden" disabled={busy} onChange={(e) => upload(e.target.files?.[0])} />
        </label>
      </div>
      {rows.length === 0 ? <p className="text-xs text-brand-muted">{ui.noFile}</p> : (
        <ul className="space-y-1">
          {rows.map((row) => (
            <li key={row.id}>
              <a href={row.path} target="_blank" rel="noreferrer" className="text-sm text-[#0C4A8A] underline">{row.name}</a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
