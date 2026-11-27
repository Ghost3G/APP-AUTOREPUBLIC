'use client';

import OpsScreen from '@/components/garage/OpsScreen';

export default function CourrierPage() {
  return (
    <OpsScreen
      active="courrier"
      title="Courrier et dossiers"
      subtitle="Réception, envoi et échéances à suivre"
      endpoint="mail"
      fields={[
        { name: 'direction', label: 'Sens', type: 'select', options: ['Reçu', 'Expédié'], required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'correspondent', label: 'Correspondant', required: true },
        { name: 'subject', label: 'Objet', required: true },
        { name: 'nature', label: 'Nature' },
        { name: 'due_date', label: 'Échéance', type: 'date' },
        { name: 'priority', label: 'Priorité', type: 'select', options: ['Normale', 'Urgente'] },
        { name: 'owner', label: 'Suivi par' },
        { name: 'notes', label: 'Notes', type: 'textarea' },
      ]}
      columns={[
        { key: 'reference', label: 'Réf.' },
        { key: 'date', label: 'Date' },
        { key: 'direction', label: 'Sens' },
        { key: 'correspondent', label: 'Correspondant' },
        { key: 'subject', label: 'Objet' },
        { key: 'due_date', label: 'Échéance' },
        { key: 'priority', label: 'Priorité' },
        { key: 'status', label: 'Statut' },
      ]}
    />
  );
}
