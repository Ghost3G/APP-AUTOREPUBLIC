'use client';

import { apiFetch } from '@/src/lib/api';
import { A4Frame } from '@/components/print/A4Frame';
import { downloadElementAsPdf } from '@/src/lib/invoice';
import DashboardShell from '@/components/dashboard/Shell';
import { useEffect, useRef, useState } from 'react';

type Person = { id: number; name: string; matricule: string; currency: string };
type PayRow = { id: number; name: string; currency: string; pointed: number; paid: number; salary: number; transportDue: number; salaryPaid?: number; transportPaid?: number; total: number; rest?: number };

const codes = ['P', 'R', 'A', 'CP', 'M', 'CN', 'MI', 'RP'];

export default function PresencesPage() {
  const today = new Date().toISOString().slice(0, 10);
  const [date, setDate] = useState(today);
  const [month, setMonth] = useState(today.slice(0, 7));
  const [staff, setStaff] = useState<Person[]>([]);
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [payroll, setPayroll] = useState<PayRow[]>([]);
  const [bulletin, setBulletin] = useState<PayRow | null>(null);
  const sheetRef = useRef<HTMLElement>(null);

  const load = () => {
    apiFetch('staff').then((r) => r.json()).then(setStaff);
    apiFetch(`attendance?date=${date}`).then((r) => r.json()).then((rows: { staff_id: number; code: string }[]) => {
      const next: Record<number, string> = {};
      rows.forEach((row) => { next[row.staff_id] = row.code; });
      setMarks(next);
    });
    apiFetch(`payroll?month=${month}`).then((r) => r.json()).then(setPayroll);
  };

  useEffect(() => { load(); }, [date, month]);

  const setCode = async (staffId: number, code: string) => {
    await apiFetch('attendance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ staff_id: staffId, date, code }),
    });
    load();
  };

  return (
    <DashboardShell active="presences" title="Présences et paie" subtitle="Pointage du jour et bulletin mensuel par devise">
      <div className="mb-4 flex gap-3">
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="input-field rounded-full px-4 py-3" />
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="input-field rounded-full px-4 py-3" />
      </div>
      <section className="card-white mb-6 overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="table-head text-brand-muted"><tr><th className="px-5 py-4 text-left">Employé</th><th className="px-5 py-4 text-left">Pointage</th></tr></thead>
          <tbody>
            {staff.map((person) => (
              <tr key={person.id} className="border-b border-brand-border">
                <td className="px-5 py-4">{person.name}</td>
                <td className="px-5 py-4">
                  <select value={marks[person.id] || ''} onChange={(e) => setCode(person.id, e.target.value)} className="input-field rounded-full px-3 py-2">
                    <option value="">—</option>
                    {codes.map((code) => <option key={code}>{code}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card-white overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="table-head text-brand-muted">
            <tr>
              {['Employé', 'Pointés', 'Payés', 'Salaire dû', 'Transport dû', 'Versé', 'Reste', 'Devise', 'Bulletin'].map((h) => <th key={h} className="px-5 py-4 text-left">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {payroll.map((row) => (
              <tr key={row.id} className="border-b border-brand-border">
                <td className="px-5 py-4">{row.name}</td>
                <td className="px-5 py-4">{row.pointed}</td>
                <td className="px-5 py-4">{row.paid}</td>
                <td className="px-5 py-4">{row.salary.toLocaleString('fr-FR')}</td>
                <td className="px-5 py-4">{row.transportDue.toLocaleString('fr-FR')}</td>
                <td className="px-5 py-4">
                  <input
                    key={`${row.id}-${month}`}
                    type="number"
                    defaultValue={row.salaryPaid || 0}
                    className="input-field w-24"
                    onBlur={(e) => apiFetch('payroll-payments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ staff_id: row.id, month, salary_paid: Number(e.target.value) || 0, transport_paid: row.transportPaid || 0 }) }).then(load)}
                  />
                </td>
                <td className="px-5 py-4 font-semibold">{(row.rest ?? row.total).toLocaleString('fr-FR')}</td>
                <td className="px-5 py-4">{row.currency}</td>
                <td className="px-5 py-4">
                  <button type="button" className="text-xs font-semibold text-[#0C4A8A]" onClick={() => setBulletin(row)}>Bulletin</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      {bulletin && (
        <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/60 p-4">
          <div className="w-full max-w-[220mm]">
            <div className="mb-3 flex justify-end gap-2 print:hidden">
              <button type="button" className="rounded-full bg-[#F5C400] px-4 py-2 text-sm font-semibold text-[#0C4A8A]" onClick={() => sheetRef.current && downloadElementAsPdf(sheetRef.current, `bulletin-${bulletin.name}.pdf`)}>Télécharger PDF</button>
              <button type="button" className="rounded-full bg-[#082B5C] px-4 py-2 text-sm font-semibold text-white" onClick={() => window.print()}>Imprimer</button>
              <button type="button" className="rounded-full border border-white/40 px-4 py-2 text-sm text-white" onClick={() => setBulletin(null)}>Fermer</button>
            </div>
            <A4Frame
              ref={sheetRef}
              kicker="Paie"
              title="Bulletin"
              reference={bulletin.name}
              date={month}
              siteLine="Présences et rémunération"
              footer={`Dû ${bulletin.total.toLocaleString('fr-FR')} ${bulletin.currency} · Versé ${((bulletin.salaryPaid || 0) + (bulletin.transportPaid || 0)).toLocaleString('fr-FR')} · Reste ${(bulletin.rest ?? bulletin.total).toLocaleString('fr-FR')}`}
            >
              <div className="a4-grid">
                <div className="a4-card"><h3>Employé</h3><p><strong>{bulletin.name}</strong></p><p className="muted">Mois {month}</p></div>
                <div className="a4-card"><h3>Pointage</h3><p>{bulletin.pointed} jour(s) pointés</p><p className="muted">{bulletin.paid} jour(s) payés</p></div>
              </div>
              <table className="a4-table">
                <thead><tr><th>Rubrique</th><th className="num">Montant</th></tr></thead>
                <tbody>
                  <tr><td>Salaire dû</td><td className="num">{bulletin.salary.toLocaleString('fr-FR')} {bulletin.currency}</td></tr>
                  <tr><td>Transport dû</td><td className="num">{bulletin.transportDue.toLocaleString('fr-FR')} {bulletin.currency}</td></tr>
                  <tr><td>Salaire versé</td><td className="num">{(bulletin.salaryPaid || 0).toLocaleString('fr-FR')} {bulletin.currency}</td></tr>
                  <tr><td>Transport versé</td><td className="num">{(bulletin.transportPaid || 0).toLocaleString('fr-FR')} {bulletin.currency}</td></tr>
                </tbody>
              </table>
              <div className="a4-total">
                <div className="a4-row"><span>Total dû</span><span>{bulletin.total.toLocaleString('fr-FR')} {bulletin.currency}</span></div>
                <div className="a4-row a4-grand"><span>Reste à payer</span><b>{(bulletin.rest ?? bulletin.total).toLocaleString('fr-FR')} {bulletin.currency}</b></div>
              </div>
            </A4Frame>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
