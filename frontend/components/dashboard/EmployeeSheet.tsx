'use client';

import { A4Frame } from '@/components/print/A4Frame';
import type { EmployeeRecord } from '@/components/dashboard/AddTechnicianModal';
import { downloadElementAsPdf } from '@/src/lib/invoice';
import { useStatusLabel, useUi } from '@/src/lib/i18n/ui';
import { dailyRate } from '@/src/lib/pay';
import { siteLabel } from '@/src/lib/sites';
import { useRef } from 'react';

function siteName(site?: string) {
  if (!site || site === 'Tous') return 'Tous les sites';
  return siteLabel(site, 'fr');
}

function money(amount: number | undefined, currency?: string) {
  const value = Number(amount) || 0;
  return `${value.toLocaleString('fr-FR')} ${currency === 'CDF' ? 'CDF' : 'USD'}`;
}

export default function EmployeeSheet({ employee, onClose }: { employee: EmployeeRecord; onClose: () => void }) {
  const ui = useUi();
  const statusLabel = useStatusLabel();
  const sheetRef = useRef<HTMLElement>(null);
  const rate = (Number(employee.monthly_salary) || 0) > 0 ? dailyRate(employee.monthly_salary) : Number(employee.day_rate) || 0;
  const fileName = `fiche-${(employee.employee_number || employee.name).replace(/\s+/g, '-')}.pdf`;

  return (
    <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-black/60 p-4">
      <div className="w-full max-w-[220mm]">
        <div className="mb-3 flex justify-end gap-2 print:hidden">
          <button type="button" className="rounded-full bg-[#F5C400] px-4 py-2 text-sm font-semibold text-[#0C4A8A]" onClick={() => sheetRef.current && downloadElementAsPdf(sheetRef.current, fileName)}>{ui.downloadPdf}</button>
          <button type="button" className="rounded-full bg-[#082B5C] px-4 py-2 text-sm font-semibold text-white" onClick={() => window.print()}>{ui.print}</button>
          <button type="button" className="rounded-full border border-white/40 px-4 py-2 text-sm text-white" onClick={onClose}>{ui.close}</button>
        </div>
        <A4Frame
          ref={sheetRef}
          kicker={ui.hr}
          title={ui.file}
          reference={employee.employee_number || 'Sans numéro'}
          date={employee.hire_date || new Date().toISOString().slice(0, 10)}
          siteLine={siteName(employee.site)}
          footer={`${employee.name} · ${employee.skills || 'Employé'} · ${employee.status}`}
        >
          <div className="a4-grid">
            <div className="a4-card" style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              {employee.photo ? (
                <img src={employee.photo} alt="" style={{ width: '28mm', height: '34mm', objectFit: 'cover', borderRadius: '10px', border: '3px solid #F5C400' }} />
              ) : (
                <div style={{ width: '28mm', height: '34mm', borderRadius: '10px', background: '#082B5C', color: '#F5C400', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '22px', fontWeight: 800 }}>
                  {employee.name.slice(0, 1)}
                </div>
              )}
              <div>
                <h3>{ui.identity}</h3>
                <p><strong>{employee.name}</strong></p>
                <p className="muted">{employee.phone || 'Sans téléphone'}</p>
                <p className="muted">{employee.email || 'Sans e-mail'}</p>
              </div>
            </div>
            <div className="a4-card">
              <h3>{ui.assignment}</h3>
              <p><strong>{employee.skills || '—'}</strong></p>
              <p className="muted">{employee.department || '—'} · {siteName(employee.site)}</p>
              <p className="muted">{employee.contract || 'CDI'} · {employee.status}</p>
            </div>
          </div>
          <table className="a4-table">
            <thead><tr><th>{ui.information}</th><th>{ui.detail}</th></tr></thead>
            <tbody>
              <tr><td>Pièce d&apos;identité</td><td>{employee.id_document || '—'}</td></tr>
              <tr><td>Adresse</td><td>{employee.address || '—'}</td></tr>
              <tr><td>Date d&apos;entrée</td><td>{employee.hire_date || '—'}</td></tr>
              <tr><td>{ui.payMode}</td><td>{statusLabel(employee.pay_mode || 'Mensuel')}</td></tr>
              <tr><td>{ui.monthlySalary}</td><td>{money(employee.monthly_salary, employee.currency)}</td></tr>
              <tr><td>{ui.dailyRate}</td><td>{money(rate, employee.currency)} · {ui.salaryOverDays}</td></tr>
              <tr><td>Transport par jour</td><td>{money(employee.transport_day, employee.currency)}</td></tr>
              <tr><td>Charge de travail</td><td>{employee.workload || 0} %</td></tr>
            </tbody>
          </table>
          {employee.observations ? <p className="a4-note">{employee.observations}</p> : <p className="a4-note">Fiche employé AUTO RECHANGE.</p>}
        </A4Frame>
      </div>
    </div>
  );
}
