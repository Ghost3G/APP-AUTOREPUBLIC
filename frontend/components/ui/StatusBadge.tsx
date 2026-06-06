type StatusVariant = 'disponible' | 'reserve' | 'vendu' | 'diagnostic' | 'en_cours' | 'attente';

const variants: Record<StatusVariant, { label: string; className: string }> = {
  disponible: { label: 'Disponible', className: 'badge-green' },
  reserve: { label: 'Réservé', className: 'badge-orange' },
  vendu: { label: 'Vendu', className: 'badge-red' },
  diagnostic: { label: 'Diagnostic', className: 'badge-blue' },
  en_cours: { label: 'En cours', className: 'badge-orange' },
  attente: { label: 'En attente pièces', className: 'badge-purple' },
};

export default function StatusBadge({ status }: { status: StatusVariant | string }) {
  const key = (status in variants ? status : 'disponible') as StatusVariant;
  const { label, className } = variants[key] ?? { label: status, className: 'badge-green' };
  return <span className={className}>{label}</span>;
}
