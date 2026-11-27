'use client';

import { apiFetch } from '@/src/lib/api';
import OpsScreen from '@/components/garage/OpsScreen';
import { FormEvent, useState } from 'react';

export default function CreancesPage() {
  const [payment, setPayment] = useState({ debt_id: '', amount: '', currency: 'USD', date: new Date().toISOString().slice(0, 10) });
  const [message, setMessage] = useState('');

  const pay = async (event: FormEvent) => {
    event.preventDefault();
    const res = await apiFetch('debt-payments', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payment),
    });
    const body = await res.json().catch(() => ({}));
    setMessage(res.ok ? 'Remboursement enregistré' : (body.error || 'Échec'));
  };

  return (
    <OpsScreen
      active="creances"
      title="Créances"
      subtitle="Dossiers et remboursements, sans mélanger USD et CDF"
      endpoint="debts"
      fields={[
        { name: 'person', label: 'Personne', required: true },
        { name: 'kind', label: 'Type', type: 'select', options: ['Créance', 'Dette'] },
        { name: 'initial_amount', label: 'Montant initial', type: 'number', required: true },
        { name: 'currency', label: 'Devise', type: 'select', options: ['USD', 'CDF'], required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'note', label: 'Note' },
      ]}
      columns={[
        { key: 'reference', label: 'N°' },
        { key: 'person', label: 'Personne' },
        { key: 'kind', label: 'Type' },
        { key: 'initial_amount', label: 'Initial' },
        { key: 'paid', label: 'Payé' },
        { key: 'balance', label: 'Solde' },
      ]}
      extra={
        <form onSubmit={pay} className="card-white grid gap-3 p-5 md:grid-cols-5">
          <input required placeholder="N° dossier" value={payment.debt_id} onChange={(e) => setPayment({ ...payment, debt_id: e.target.value })} className="input-field rounded-full px-4 py-3" />
          <input required type="number" placeholder="Montant" value={payment.amount} onChange={(e) => setPayment({ ...payment, amount: e.target.value })} className="input-field rounded-full px-4 py-3" />
          <select value={payment.currency} onChange={(e) => setPayment({ ...payment, currency: e.target.value })} className="input-field rounded-full px-4 py-3">
            <option>USD</option>
            <option>CDF</option>
          </select>
          <input type="date" value={payment.date} onChange={(e) => setPayment({ ...payment, date: e.target.value })} className="input-field rounded-full px-4 py-3" />
          <button className="btn-primary rounded-full" type="submit">Rembourser</button>
          {message ? <p className="text-sm text-brand-muted md:col-span-5">{message}</p> : null}
        </form>
      }
    />
  );
}
