'use client';

import OpsScreen from '@/components/garage/OpsScreen';

export default function VentesArticlesPage() {
  return (
    <OpsScreen
      active="boutique"
      title="Ventes d'articles"
      subtitle="Sorties de stock de la boutique"
      endpoint="shop-sales"
      fields={[
        { name: 'article_id', label: "N° de l'article", type: 'number', required: true },
        { name: 'quantity', label: 'Quantité', type: 'number', required: true },
        { name: 'unit_price', label: 'Prix unitaire', type: 'number' },
        { name: 'currency', label: 'Devise', type: 'select', options: ['USD', 'CDF'] },
        { name: 'client', label: 'Client' },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'site', label: 'Site', type: 'select', options: ['showroom', 'garage_limete', 'garage_gombe', 'garage_lubumbashi', 'garage_kolwezi'] },
      ]}
      columns={[
        { key: 'reference', label: 'N°' },
        { key: 'date', label: 'Date' },
        { key: 'designation', label: 'Article' },
        { key: 'quantity', label: 'Qté' },
        { key: 'unit_price', label: 'Prix' },
        { key: 'client', label: 'Client' },
      ]}
    />
  );
}
