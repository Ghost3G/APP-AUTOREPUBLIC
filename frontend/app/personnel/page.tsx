'use client';

import OpsScreen from '@/components/garage/OpsScreen';

export default function PersonnelPage() {
  return (
    <OpsScreen
      active="personnel"
      title="Personnel"
      subtitle="Employés, salaire, transport et devise de paie"
      endpoint="staff"
      fields={[
        { name: 'name', label: 'Nom', required: true },
        { name: 'job', label: 'Poste' },
        { name: 'phone', label: 'Téléphone' },
        { name: 'hire_date', label: "Date d'embauche", type: 'date' },
        { name: 'pay_mode', label: 'Mode de paie', type: 'select', options: ['Mensuel', 'Journalier'] },
        { name: 'monthly_salary', label: 'Salaire mensuel', type: 'number' },
        { name: 'day_rate', label: 'Taux journalier (salaire ÷ 26)', type: 'number', readOnly: true },
        { name: 'transport_day', label: 'Transport par jour', type: 'number' },
        { name: 'currency', label: 'Devise', type: 'select', options: ['USD', 'CDF'], required: true },
        { name: 'status', label: 'Statut', type: 'select', options: ['Actif', 'Sorti'] },
      ]}
      columns={[
        { key: 'matricule', label: 'Matricule' },
        { key: 'name', label: 'Nom' },
        { key: 'job', label: 'Poste' },
        { key: 'pay_mode', label: 'Paie' },
        { key: 'monthly_salary', label: 'Salaire' },
        { key: 'currency', label: 'Devise' },
        { key: 'status', label: 'Statut' },
      ]}
    />
  );
}
