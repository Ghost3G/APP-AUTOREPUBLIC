'use client';

import { useCallback, useEffect, useState } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import { useUi } from '@/src/lib/i18n/ui';
import { apiFetch } from '@/src/lib/api';
import { socket } from '@/src/lib/authContext';
import { FileText, Plus, Trash2 } from 'lucide-react';

type DocumentItem = {
  id: number;
  title: string;
  type: string;
  vehicle: string;
  client: string;
  fileName: string;
  status: string;
  createdAt?: string;
};

export default function DocumentsPage() {
  const ui = useUi();
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', type: 'Contrat', vehicle: '', client: '', fileName: '' });
  const [fileContent, setFileContent] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiFetch('documents');
      if (res.ok) setDocuments(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
    const onAdded = (doc: DocumentItem) => setDocuments((prev) => [doc, ...prev]);
    socket.on('document:added', onAdded);
    return () => {
      socket.off('document:added', onAdded);
    };
  }, [loadDocuments]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    try {
      const res = await apiFetch('documents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          fileContent: fileContent || undefined,
        }),
      });
      if (res.ok) {
        setForm({ title: '', type: 'Contrat', vehicle: '', client: '', fileName: '' });
        setFileContent(null);
        setShowForm(false);
        await loadDocuments();
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleFileChange = (file: File | null) => {
    if (!file) {
      setFileContent(null);
      setForm((f) => ({ ...f, fileName: '' }));
      return;
    }
    setForm((f) => ({ ...f, fileName: file.name }));
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const base64 = result.includes(',') ? result.split(',')[1] : result;
      setFileContent(base64);
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Supprimer ce document ?')) return;
    try {
      const res = await apiFetch(`documents/${id}`, { method: 'DELETE' });
      if (res.ok) setDocuments((prev) => prev.filter((d) => d.id !== id));
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <DashboardShell
      active="showroom"
      breadcrumbs={[
        { label: 'Accueil', href: '/dashboard' },
        { label: 'Showroom', href: '/showroom' },
        { label: 'Documents' },
      ]}
      subtitle="Contrats, bons de livraison et pièces jointes"
    >
      <div className="mb-6 flex justify-end">
        <button type="button" onClick={() => setShowForm((v) => !v)} className="btn-primary">
          <Plus size={16} />
          Ajouter un document
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card-white mb-6 grid gap-4 p-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="mb-1 block text-sm font-medium">Titre *</label>
            <input
              value={form.title}
              onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm"
              placeholder="Contrat de vente — Land Cruiser 300"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Type</label>
            <select
              value={form.type}
              onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm"
            >
              {['Contrat', 'Bon de livraison', 'Photo', 'Assurance', 'Autre'].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Fichier</label>
            <input
              type="file"
              onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Véhicule</label>
            <input
              value={form.vehicle}
              onChange={(e) => setForm((f) => ({ ...f, vehicle: e.target.value }))}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium">Client</label>
            <input
              value={form.client}
              onChange={(e) => setForm((f) => ({ ...f, client: e.target.value }))}
              className="w-full rounded-lg border border-brand-border px-3 py-2 text-sm"
            />
          </div>
          <div className="sm:col-span-2 flex gap-2">
            <button type="submit" className="btn-primary">{ui.record}</button>
            <button type="button" onClick={() => setShowForm(false)} className="btn-outline">{ui.cancel}</button>
          </div>
        </form>
      )}

      <div className="card-white overflow-hidden">
        {loading ? (
          <p className="p-8 text-center text-brand-muted">{ui.loading}</p>
        ) : documents.length === 0 ? (
          <p className="p-8 text-center text-brand-muted">{ui.noDocument}</p>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="table-head">
              <tr>
                {['Document', 'Type', 'Véhicule', 'Client', 'Statut', ''].map((h) => (
                  <th key={h} className="table-th">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-border">
              {documents.map((doc) => (
                <tr key={doc.id} className="table-row-hover">
                  <td className="table-td">
                    <div className="flex items-center gap-2">
                      <FileText size={16} className="text-brand-red" />
                      <div>
                        <p className="font-semibold">{doc.title}</p>
                        {doc.fileName && <p className="text-xs text-brand-muted">{doc.fileName}</p>}
                      </div>
                    </div>
                  </td>
                  <td className="table-td">{doc.type}</td>
                  <td className="table-td">{doc.vehicle || '—'}</td>
                  <td className="table-td">{doc.client || '—'}</td>
                  <td className="table-td"><span className="badge-green">{doc.status}</span></td>
                  <td className="table-td">
                    <button type="button" onClick={() => handleDelete(doc.id)} className="rounded-lg p-1.5 text-brand-muted hover:bg-red-500/10 hover:text-brand-red">
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardShell>
  );
}
