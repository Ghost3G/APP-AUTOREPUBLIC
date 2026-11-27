import EmployeeSheet from '@/components/dashboard/EmployeeSheet';
import { apiFetch } from '@/src/lib/api';
import { dailyRate } from '@/src/lib/pay';
import { useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';
import React, { useEffect, useState } from 'react';

export type EmployeeRecord = {
  id?: number;
  name: string;
  skills: string;
  workload: number;
  status: string;
  employee_number?: string;
  department?: string;
  phone?: string;
  email?: string;
  site?: string;
  hire_date?: string;
  id_document?: string;
  address?: string;
  pay_mode?: string;
  monthly_salary?: number;
  day_rate?: number;
  transport_day?: number;
  currency?: string;
  contract?: string;
  observations?: string;
  photo?: string;
};

const DEPARTMENTS = [
  'Atelier mécanique',
  'Électricité auto',
  'Carrosserie',
  'Pneumatiques',
  'Magasin / stock',
  'Showroom / vente',
  'Réception',
  'Administration',
  'Comptabilité',
  'Direction',
];

const emptyForm = (): EmployeeRecord => ({
  name: '',
  skills: '',
  workload: 0,
  status: 'Disponible',
  employee_number: '',
  department: 'Atelier mécanique',
  phone: '',
  email: '',
  site: 'Tous',
  hire_date: new Date().toISOString().slice(0, 10),
  id_document: '',
  address: '',
  pay_mode: 'Mensuel',
  monthly_salary: 0,
  day_rate: 0,
  transport_day: 0,
  currency: 'USD',
  contract: 'CDI',
  observations: '',
  photo: '',
});

type Props = {
  isOpen: boolean;
  employee?: EmployeeRecord | null;
  onClose: () => void;
  onSuccess: () => void;
};

export default function AddTechnicianModal({ isOpen, employee, onClose, onSuccess }: Props) {
  const [formData, setFormData] = useState<EmployeeRecord>(emptyForm);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const { sites } = useSiteCatalog();
  const ui = useUi();

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    const next = employee ? { ...emptyForm(), ...employee } : emptyForm();
    if ((next.monthly_salary || 0) > 0) next.day_rate = dailyRate(next.monthly_salary);
    setFormData(next);
  }, [isOpen, employee]);

  if (!isOpen) return null;

  const set = (patch: Partial<EmployeeRecord>) => setFormData((prev) => ({ ...prev, ...patch }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const res = await apiFetch(employee?.id ? `technicians/${employee.id}` : 'technicians', {
        method: employee?.id ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || "Erreur lors de l'enregistrement de la fiche");
      onSuccess();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erreur inconnue');
    } finally {
      setIsLoading(false);
    }
  };

  const field = (label: string, control: React.ReactNode) => (
    <label className="block text-sm font-semibold text-brand-muted">
      {label}
      <div className="mt-2">{control}</div>
    </label>
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-[2rem] border border-brand-border bg-brand-surface p-6 shadow-2xl md:p-8">
        <h2 className="mb-1 text-2xl font-bold text-brand-heading">{employee?.id ? ui.employeeFile : ui.addEmployeeTitle}</h2>
        <p className="mb-6 text-sm text-brand-muted">{ui.employeeIntro}</p>

        {error && (
          <div className="mb-4 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-brand-muted">{ui.identity}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {field('Photo', (
                <div>
                  {formData.photo ? <img src={formData.photo} alt="" className="mb-2 h-14 w-14 rounded-full object-cover" /> : null}
                  <input type="file" accept="image/*" className="text-sm" onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const bytes = new Uint8Array(await file.arrayBuffer());
                    let binary = '';
                    bytes.forEach((byte) => { binary += String.fromCharCode(byte); });
                    const sent = await apiFetch('attachments', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ entity: 'employee', entity_id: String(employee?.id || 'new'), name: file.name, mime: file.type, fileContent: btoa(binary) }) });
                    const row = await sent.json();
                    if (row.path) set({ photo: row.path });
                  }} />
                </div>
              ))}
              {field('Nom complet *', <input required className="modal-input" value={formData.name} onChange={(e) => set({ name: e.target.value })} placeholder="Nom et prénom" />)}
              {field('Numéro employé', <input className="modal-input" value={formData.employee_number || ''} onChange={(e) => set({ employee_number: e.target.value })} placeholder="Laissé vide = numéro automatique" />)}
              {field('Téléphone', <input className="modal-input" value={formData.phone || ''} onChange={(e) => set({ phone: e.target.value })} placeholder="+243 …" />)}
              {field('E-mail', <input type="email" className="modal-input" value={formData.email || ''} onChange={(e) => set({ email: e.target.value })} placeholder="nom@autorepublic.com" />)}
              {field('Pièce d\'identité', <input className="modal-input" value={formData.id_document || ''} onChange={(e) => set({ id_document: e.target.value })} placeholder="Carte d'électeur, passeport…" />)}
              {field('Adresse', <input className="modal-input" value={formData.address || ''} onChange={(e) => set({ address: e.target.value })} placeholder="Quartier, commune" />)}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-brand-muted">{ui.assignment}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {field('Département', (
                <select className="modal-input" value={formData.department || ''} onChange={(e) => set({ department: e.target.value })}>
                  {DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}
                </select>
              ))}
              {field('Poste / spécialité', <input required className="modal-input" value={formData.skills} onChange={(e) => set({ skills: e.target.value })} placeholder="Mécanicien, électricien, vendeur…" />)}
              {field('Site', (
                <select className="modal-input" value={formData.site || 'Tous'} onChange={(e) => set({ site: e.target.value })}>
                  <option value="Tous">Tous les sites</option>
                  {sites.map((site) => <option key={site.id} value={site.id}>{site.label}</option>)}
                </select>
              ))}
              {field('Date d\'embauche', <input type="date" className="modal-input" value={formData.hire_date || ''} onChange={(e) => set({ hire_date: e.target.value })} />)}
              {field('Contrat', (
                <select className="modal-input" value={formData.contract || 'CDI'} onChange={(e) => set({ contract: e.target.value })}>
                  <option>CDI</option>
                  <option>CDD</option>
                  <option>Journalier</option>
                  <option>Stage</option>
                </select>
              ))}
              {field('Statut', (
                <select className="modal-input" value={formData.status} onChange={(e) => set({ status: e.target.value })}>
                  <option>Disponible</option>
                  <option>Occupé</option>
                  <option>En diagnostic</option>
                  <option>Absent</option>
                  <option>Sorti</option>
                </select>
              ))}
            </div>
          </section>

          <section className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wide text-brand-muted">{ui.pay}</h3>
            <div className="grid gap-4 md:grid-cols-2">
              {field('Mode de paie', (
                <select className="modal-input" value={formData.pay_mode || 'Mensuel'} onChange={(e) => set({ pay_mode: e.target.value })}>
                  <option>Mensuel</option>
                  <option>Journalier</option>
                </select>
              ))}
              {field('Devise', (
                <select className="modal-input" value={formData.currency || 'USD'} onChange={(e) => set({ currency: e.target.value })}>
                  <option>USD</option>
                  <option>CDF</option>
                </select>
              ))}
              {field('Salaire mensuel', <input type="number" min="0" className="modal-input" value={formData.monthly_salary ?? 0} onChange={(e) => { const monthly_salary = Number(e.target.value) || 0; set({ monthly_salary, day_rate: dailyRate(monthly_salary) }); }} />)}
              {field('Taux journalier', (
                <>
                  <input type="number" readOnly className="modal-input bg-[var(--table-head)]" value={formData.day_rate ?? 0} title="Salaire mensuel divisé par 26 jours de travail" />
                  <span className="mt-1 block text-xs font-normal">Salaire mensuel ÷ 26 jours de travail</span>
                </>
              ))}
              {field('Transport par jour', <input type="number" min="0" className="modal-input" value={formData.transport_day ?? 0} onChange={(e) => set({ transport_day: Number(e.target.value) || 0 })} />)}
              {field('Charge de travail (%)', <input type="number" min="0" max="100" className="modal-input" value={formData.workload} onChange={(e) => set({ workload: Number(e.target.value) || 0 })} />)}
            </div>
          </section>

          {field('Observations', <textarea rows={3} className="modal-input !rounded-2xl" value={formData.observations || ''} onChange={(e) => set({ observations: e.target.value })} placeholder="Personne à prévenir, horaires, remarques…" />)}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={() => setPreview(true)} className="rounded-full border border-brand-border px-5 py-3 text-sm font-semibold text-brand-heading">{ui.previewPdf}</button>
            <button type="button" onClick={onClose} disabled={isLoading} className="modal-btn-cancel">{ui.cancel}</button>
            <button type="submit" disabled={isLoading} className="btn-primary flex-1 rounded-full px-5 py-3 disabled:opacity-50">
              {isLoading ? ui.adding : employee?.id ? ui.saveFile : ui.add}
            </button>
          </div>
        </form>
      </div>
      {preview && <EmployeeSheet employee={formData} onClose={() => setPreview(false)} />}
    </div>
  );
}
