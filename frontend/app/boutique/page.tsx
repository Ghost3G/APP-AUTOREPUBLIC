'use client';

import OpsScreen from '@/components/garage/OpsScreen';

export default function BoutiquePage() {
  return (
    <OpsScreen
      active="boutique"
      title="Boutique"
      subtitle="Articles du magasin : parfums, batteries, pneus, huiles"
      endpoint="shop-articles"
      fields={[
        { name: 'designation', label: 'Désignation', required: true },
        { name: 'category', label: 'Catégorie', type: 'select', options: ['Parfum / désodorisant', 'Batterie', 'Huile / lubrifiant', 'Pneumatique', 'Accessoire auto', 'Produit d\'entretien', 'Autre'] },
        { name: 'quantity', label: 'Quantité reçue', type: 'number', required: true },
        { name: 'purchase_price', label: "Prix d'achat", type: 'number' },
        { name: 'sale_price', label: 'Prix de vente', type: 'number' },
        { name: 'currency', label: 'Devise', type: 'select', options: ['USD', 'CDF'], required: true },
        { name: 'threshold', label: 'Seuil de stock', type: 'number' },
      ]}
      columns={[
        { key: 'reference', label: 'Code' },
        { key: 'designation', label: 'Article' },
        { key: 'category', label: 'Catégorie' },
        { key: 'quantity', label: 'Reçu' },
        { key: 'sold', label: 'Vendu' },
        { key: 'remaining', label: 'Reste' },
        { key: 'sale_price', label: 'Prix' },
      ]}
    />
  );
}
