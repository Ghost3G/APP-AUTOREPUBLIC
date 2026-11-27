'use client';
import { apiFetch } from '@/src/lib/api';

import { useState, useEffect } from 'react';
import DashboardShell from '@/components/dashboard/Shell';
import StatCard from '@/components/ui/StatCard';
import AddAppointmentModal from '@/components/dashboard/AddAppointmentModal';
import { useUi } from '@/src/lib/i18n/ui';
import { socket, useAuth } from '@/src/lib/authContext';
import { Trash2 } from 'lucide-react';

interface Appointment {
  id: number;
  client: string;
  vehicle: string;
  date: string;
  time: string;
  status: string;
  createdAt: string;
}

export default function RendezVousPage() {
  const { hasRole } = useAuth();
  const ui = useUi();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const loadAppointments = () => {
    apiFetch('appointments')
      .then(res => res.json())
      .then(data => {
        setAppointments(data);
        setIsLoading(false);
      })
      .catch(err => {
        console.error(err);
        setIsLoading(false);
      });
  };

  useEffect(() => {
    loadAppointments();

    const handleAppointmentAdded = (newAppointment: Appointment) => {
      setAppointments(prev => {
        const updated = [newAppointment, ...prev];
        // Sort by date then time
        return updated.sort((a, b) => {
          if (a.date !== b.date) return a.date.localeCompare(b.date);
          return a.time.localeCompare(b.time);
        });
      });
    };

    socket.on('appointment:added', handleAppointmentAdded);

    return () => {
      socket.off('appointment:added', handleAppointmentAdded);
    };
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm('Voulez-vous vraiment supprimer ce rendez-vous ?')) return;
    try {
      const res = await apiFetch(`appointments/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Échec de la suppression sur le serveur');
      setAppointments(prev => prev.filter(app => app.id !== id));
    } catch (err) {
      alert('Erreur lors de la suppression: ' + (err instanceof Error ? err.message : String(err)));
    }
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const todayAppointments = appointments.filter(a => a.date === todayStr);
  const confirmedToday = todayAppointments.filter(a => a.status === 'Confirmé').length;
  
  const pendingCount = appointments.filter(a => a.status === 'En attente').length;
  const canceledCount = appointments.filter(a => a.status === 'Annulé').length;

  return (
    <DashboardShell active="rendezvous">
      <div className="space-y-6">
        <div className="flex justify-end">
          <button type="button" onClick={() => setIsModalOpen(true)} className="btn-primary rounded-full">
            Nouvelle visite
          </button>
        </div>

        <div className="grid gap-4 xl:grid-cols-3">
          <StatCard title="Rendez-vous aujourd'hui" value={todayAppointments.length.toString()} accent="blue" subtitle={`${confirmedToday} confirmés`} />
          <StatCard title="En attente" value={pendingCount.toString()} accent="orange" subtitle="À traiter" />
          <StatCard title="Annulations" value={canceledCount.toString()} accent="red" subtitle="Historique" />
        </div>

        <div className="card-surface">
          <h2 className="text-xl font-semibold text-brand-heading mb-4">Prochains rendez-vous</h2>
          <div className="space-y-4">
            {isLoading ? (
              <p className="text-brand-muted">{ui.loadingAgenda}</p>
            ) : appointments.length === 0 ? (
              <p className="text-brand-muted">{ui.noAppointment}</p>
            ) : (
              appointments.map((item) => (
                <div key={item.id} className="flex items-center justify-between rounded-3xl border border-brand-border bg-[var(--table-head)] p-5 transition hover:border-brand-muted/30">
                  <div>
                    <div className="flex items-center gap-3">
                      <p className="font-semibold text-brand-heading text-lg">
                        {item.time} - {item.vehicle}
                      </p>
                      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                        item.status === 'Confirmé' ? 'bg-green-100 text-green-700' :
                        item.status === 'En attente' ? 'bg-orange-100 text-orange-700' :
                        item.status === 'Annulé' ? 'bg-red-100 text-red-700' :
                        'bg-[var(--table-head)] text-brand-muted'
                      }`}>
                        {item.status}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-brand-muted">Client: {item.client} | Date: {item.date}</p>
                  </div>
                  {hasRole(['ADMIN', 'SUPER_ADMIN']) && (
                    <button
                      onClick={() => handleDelete(item.id)}
                      className="rounded-lg p-2 text-red-500 transition hover:bg-red-500/10"
                      title="Supprimer"
                    >
                      <Trash2 size={20} />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <AddAppointmentModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSuccess={() => {}}
      />
    </DashboardShell>
  );
}
