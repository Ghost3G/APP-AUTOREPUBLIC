'use client';

import OpsScreen from '@/components/garage/OpsScreen';

export default function EncaissementsPage() {
  return (
    <OpsScreen
      active="encaissements"
      title="Encaissements"
      subtitle="Entrées d'argent liées à une vente, une facture ou l'atelier"
      endpoint="cash-entries"
      fields={[
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'amount', label: 'Montant', type: 'number', required: true },
        { name: 'currency', label: 'Devise', type: 'select', options: ['USD', 'CDF'], required: true },
        { name: 'mode', label: 'Mode', type: 'select', options: ['Espèces', 'Virement bancaire', 'Mobile Money', 'Chèque', 'Carte bancaire'] },
        { name: 'client', label: 'Client' },
        { name: 'sale_id', label: 'N° de vente', type: 'number' },
        { name: 'invoice_id', label: 'N° de facture', type: 'number' },
        { name: 'site', label: 'Site', type: 'select', options: ['showroom', 'garage_limete', 'garage_gombe', 'garage_lubumbashi', 'garage_kolwezi'] },
        { name: 'note', label: 'Note' },
      ]}
      columns={[
        { key: 'reference', label: 'N°' },
        { key: 'date', label: 'Date' },
        { key: 'client', label: 'Client' },
        { key: 'mode', label: 'Mode' },
        { key: 'amount', label: 'Montant' },
        { key: 'site', label: 'Site' },
      ]}
    />
  );
}
