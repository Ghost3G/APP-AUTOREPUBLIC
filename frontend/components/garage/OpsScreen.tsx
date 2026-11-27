'use client';

import { apiFetch } from '@/src/lib/api';
import { useUi } from '@/src/lib/i18n/ui';
import { dailyRate } from '@/src/lib/pay';
import DashboardShell from '@/components/dashboard/Shell';
import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';

export type OpsField = {
  name: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'select' | 'textarea';
  options?: string[];
  required?: boolean;
  readOnly?: boolean;
};

export type OpsColumn = {
  key: string;
  label: string;
};

type OpsScreenProps = {
  active: string;
  title: string;
  subtitle: string;
  endpoint: string;
  columns: OpsColumn[];
  fields: OpsField[];
  extra?: ReactNode;
};

function moneyLabel(row: Record<string, unknown>, key: string) {
  const value = row[key];
  if (typeof value !== 'number' && typeof value !== 'string') return value == null ? '' : String(value);
  const amount = Number(value);
  if (!Number.isFinite(amount)) return String(value);
  const currency = row.currency === 'CDF' ? ' CDF' : ' $';
  return amount.toLocaleString('fr-FR') + currency;
}

export default function OpsScreen({ active, title, subtitle, endpoint, columns, fields, extra }: OpsScreenProps) {
  const ui = useUi();
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  const load = () => {
    apiFetch(endpoint)
      .then((res) => res.json())
      .then((data) => setRows(Array.isArray(data) ? data : []))
      .catch(() => setRows([]));
  };

  useEffect(() => {
    load();
  }, [endpoint]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    const res = await apiFetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(form),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(body.error || 'Enregistrement impossible');
      return;
    }
    setForm({});
    load();
  };

  const remove = async (id: unknown) => {
    if (!confirm(ui.confirmDelete)) return;
    await apiFetch(`${endpoint}/${id}`, { method: 'DELETE' });
    load();
  };

  return (
    <DashboardShell active={active} title={title} subtitle={subtitle}>
      <div className="space-y-6">
        <form onSubmit={submit} className="card-white grid gap-4 p-5 md:grid-cols-3">
          {fields.map((field) => (
            <label key={field.name} className="text-sm font-semibold text-brand-muted">
              {field.label}
              {field.type === 'select' ? (
                <select
                  required={field.required}
                  value={form[field.name] || ''}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                  className="input-field mt-2 w-full rounded-full px-4 py-3"
                >
                  <option value="">{ui.choose}</option>
                  {field.options?.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              ) : field.type === 'textarea' ? (
                <textarea
                  required={field.required}
                  value={form[field.name] || ''}
                  onChange={(e) => setForm({ ...form, [field.name]: e.target.value })}
                  className="input-field mt-2 w-full rounded-2xl px-4 py-3"
                />
              ) : (
                <input
                  required={field.required}
                  readOnly={field.readOnly}
                  type={field.type || 'text'}
                  value={form[field.name] || ''}
                  onChange={(e) => {
                    const next = { ...form, [field.name]: e.target.value };
                    if (field.name === 'monthly_salary' && fields.some((item) => item.name === 'day_rate')) {
                      next.day_rate = String(dailyRate(Number(e.target.value)));
                    }
                    setForm(next);
                  }}
                  className="input-field mt-2 w-full rounded-full px-4 py-3"
                />
              )}
            </label>
          ))}
          <div className="flex items-end">
            <button className="btn-primary rounded-full" type="submit">{ui.record}</button>
          </div>
          {error ? <p className="text-sm text-red-600 md:col-span-3">{error}</p> : null}
        </form>

        {extra}

        <section className="card-white overflow-x-auto">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                {columns.map((column) => (
                  <th key={column.key} className="px-5 py-4">{column.label}</th>
                ))}
                <th className="px-5 py-4 text-right"> </th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length + 1} className="px-5 py-8 text-center text-brand-muted">{ui.noRow}</td>
                </tr>
              ) : rows.map((row) => (
                <tr key={String(row.id)} className="border-b border-brand-border">
                  {columns.map((column) => (
                    <td key={column.key} className="px-5 py-4">
                      {column.key === 'amount' || column.key.endsWith('_amount') || column.key.includes('price') || column.key === 'balance' || column.key === 'paid' || column.key === 'total' || column.key === 'salary'
                        ? moneyLabel(row, column.key)
                        : String(row[column.key] ?? '')}
                    </td>
                  ))}
                  <td className="px-5 py-4 text-right">
                    <button type="button" onClick={() => remove(row.id)} className="rounded-lg p-1.5 text-red-500 hover:bg-red-500/10" title={ui.delete}>
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </DashboardShell>
  );
}
