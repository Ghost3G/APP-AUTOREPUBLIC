'use client';
import { apiFetch } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddTechnicianModal, { EmployeeRecord } from '@/components/dashboard/AddTechnicianModal';
import EmployeeSheet from '@/components/dashboard/EmployeeSheet';
import { socket, useAuth } from '@/src/lib/authContext';
import { useStatusLabel, useUi } from '@/src/lib/i18n/ui';
import { dailyRate } from '@/src/lib/pay';
import { siteLabel } from '@/src/lib/sites';
import { Trash2 } from 'lucide-react';

interface Technician extends EmployeeRecord {
  id: number;
}

export default function TechniciensPage() {
  const { hasRole } = useAuth();
  const ui = useUi();
  const statusLabel = useStatusLabel();
  const [technicians, setTechnicians] = useState<Technician[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editing, setEditing] = useState<Technician | null>(null);
  const [sheet, setSheet] = useState<Technician | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadTechnicians = () => {
    apiFetch('technicians')
      .then(res => res.json())
      .then(data => {
        setTechnicians(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadTechnicians();

    const handleTechnicianAdded = (newTech: Technician) => {
      setTechnicians(prev => {
        const exists = prev.find(t => t.id === newTech.id);
        if (exists) return prev;
        return [...prev, newTech].sort((a, b) => a.name.localeCompare(b.name));
      });
    };

    socket.on('technician:added', handleTechnicianAdded);

    return () => {
      socket.off('technician:added', handleTechnicianAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment retirer cet employé ?')) return;
    try {
      const res = await apiFetch(`technicians/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setTechnicians(prev => prev.filter(t => t.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const canManage = hasRole(['ADMIN', 'SUPER_ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE']);
  const siteName = (site?: string) => (!site || site === 'Tous' ? 'Tous' : siteLabel(site, 'fr'));
  const payLabel = (tech: Technician) => {
    const unit = tech.currency === 'CDF' ? ' CDF' : ' $';
    const salary = Number(tech.monthly_salary) || 0;
    const rate = salary > 0 ? dailyRate(salary) : Number(tech.day_rate) || 0;
    if (tech.pay_mode === 'Journalier') return rate ? `${rate.toLocaleString('fr-FR')}${unit} / j` : '—';
    if (!salary) return '—';
    return `${salary.toLocaleString('fr-FR')}${unit} · ${rate.toLocaleString('fr-FR')}${unit}/j`;
  };

  // KPIs
  const totalActive = technicians.length;
  const availableCount = technicians.filter(t => t.status === 'Disponible').length;
  const inDiagCount = technicians.filter(t => t.status === 'En diagnostic').length;
  const occupiedCount = technicians.filter(t => t.status === 'Occupé').length;

  return (
    <DashboardShell active="techniciens">
      <div className="space-y-6">
        {canManage && (
          <div className="flex justify-end">
            <button type="button" onClick={() => { setEditing(null); setIsModalOpen(true); }} className="btn-primary rounded-full">
              {ui.addEmployee}
            </button>
          </div>
        )}

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title={ui.totalStaff} value={totalActive.toString()} accent="green" subtitle={ui.teamMembers} />
          <StatCard title={ui.ordersNow} value={(inDiagCount + occupiedCount).toString()} accent="orange" subtitle={`${inDiagCount} ${ui.inDiagnosis}`} />
          <StatCard title={ui.available} value={availableCount.toString()} accent="blue" subtitle={ui.readyToWork} />
        </div>

        <div className="card-surface overflow-hidden">
          <table className="min-w-full text-left text-sm text-brand-heading">
            <thead className="table-head text-brand-muted">
              <tr>
                <th className="px-5 py-4">{ui.number}</th>
                <th className="px-5 py-4">{ui.fullName}</th>
                <th className="px-5 py-4">{ui.department}</th>
                <th className="px-5 py-4">{ui.job}</th>
                <th className="px-5 py-4">{ui.site}</th>
                <th className="px-5 py-4">{ui.salary}</th>
                <th className="px-5 py-4">{ui.status}</th>
                <th className="px-5 py-4 text-right">{ui.actions}</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-brand-muted">
                    {ui.loadingTeam}
                  </td>
                </tr>
              ) : technicians.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-8 text-center text-brand-muted">
                    {ui.noEmployee}
                  </td>
                </tr>
              ) : (
                technicians.map((tech) => (
                  <tr key={tech.id} className="border-b border-brand-border table-row-hover">
                    <td className="px-5 py-4 text-brand-muted">{tech.employee_number || '—'}</td>
                    <td className="px-5 py-4 font-medium text-brand-heading">
                      <div className="flex items-center gap-3">
                        {tech.photo ? (
                          <img src={tech.photo} alt="" className="h-10 w-10 rounded-full object-cover" />
                        ) : (
                          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#082B5C] text-xs font-bold text-[#F5C400]">
                            {tech.name.slice(0, 1)}
                          </span>
                        )}
                        <div>
                          {tech.name}
                          {tech.phone ? <div className="text-xs font-normal text-brand-muted">{tech.phone}</div> : null}
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-brand-muted">{tech.department || '—'}</td>
                    <td className="px-5 py-4 text-brand-muted">{tech.skills}</td>
                    <td className="px-5 py-4 text-brand-muted">{siteName(tech.site)}</td>
                    <td className="px-5 py-4 text-brand-heading">{payLabel(tech)}</td>
                    <td className="px-5 py-4">
                      <span className={`inline-block px-3 py-1 text-xs font-semibold rounded-full ${
                        tech.status === 'Disponible' ? 'bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-400' :
                        tech.status === 'En diagnostic' ? 'bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-400' :
                        tech.status === 'Occupé' ? 'bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400' :
                        'bg-[var(--table-head)] text-brand-muted'
                      }`}>
                        {statusLabel(tech.status)}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-1">
                        <button type="button" onClick={() => setSheet(tech)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#0C4A8A] hover:bg-[var(--hover-subtle)]">PDF</button>
                        {canManage && (
                          <button type="button" onClick={() => { setEditing(tech); setIsModalOpen(true); }} className="rounded-lg px-3 py-2 text-sm font-semibold text-brand-heading hover:bg-[var(--hover-subtle)]">{ui.fiche}</button>
                        )}
                        {canManage && (
                          <button
                            onClick={() => handleDelete(tech.id)}
                            className="rounded-lg p-2 text-red-500 hover:bg-red-500/10 transition"
                            title={ui.delete}
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {sheet && <EmployeeSheet employee={sheet} onClose={() => setSheet(null)} />}

      <AddTechnicianModal
        isOpen={isModalOpen}
        employee={editing}
        onClose={() => { setIsModalOpen(false); setEditing(null); }}
        onSuccess={loadTechnicians}
      />
    </DashboardShell>
  );
}
