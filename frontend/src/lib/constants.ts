import type { LucideIcon } from 'lucide-react';
import {
  Car,
  Wrench,
  ClipboardList,
  CircleCheck,
  FileText,
  CircleDollarSign,
} from 'lucide-react';

export type KpiItem = {
  label: string;
  value: string;
  hint: string;
  hintColor: 'green' | 'blue' | 'orange' | 'red' | 'purple';
  icon: LucideIcon;
  iconBg: string;
  iconColor: string;
};

export const dashboardKpis: KpiItem[] = [
  {
    label: 'Véhicules showroom',
    value: '38',
    hint: 'Disponibles',
    hintColor: 'green',
    icon: Car,
    iconBg: 'bg-red-50',
    iconColor: 'text-brand-red',
  },
  {
    label: 'Véhicules au garage',
    value: '14',
    hint: 'En cours',
    hintColor: 'blue',
    icon: Wrench,
    iconBg: 'bg-blue-50',
    iconColor: 'text-blue-600',
  },
  {
    label: 'Réparations en cours',
    value: '8',
    hint: 'Ordres de travail',
    hintColor: 'orange',
    icon: ClipboardList,
    iconBg: 'bg-orange-50',
    iconColor: 'text-orange-600',
  },
  {
    label: 'Véhicules prêts',
    value: '5',
    hint: 'À livrer',
    hintColor: 'green',
    icon: CircleCheck,
    iconBg: 'bg-emerald-50',
    iconColor: 'text-emerald-600',
  },
  {
    label: 'Factures impayées',
    value: '3',
    hint: 'Total impayé : 3 450 $',
    hintColor: 'red',
    icon: FileText,
    iconBg: 'bg-red-50',
    iconColor: 'text-brand-red',
  },
  {
    label: 'Revenu du mois',
    value: '42 500 $',
    hint: '+12,5 % vs mois dernier',
    hintColor: 'green',
    icon: CircleDollarSign,
    iconBg: 'bg-purple-50',
    iconColor: 'text-purple-600',
  },
];

export const revenueChartData = {
  months: ['Juin', 'Juil', 'Août', 'Sept', 'Oct', 'Nov', 'Déc', 'Jan', 'Fév', 'Mars', 'Avr', 'Mai'],
  showroom: [18, 22, 20, 24, 26, 28, 25, 30, 27, 32, 29, 28.5],
  garage: [8, 10, 9, 11, 12, 13, 11, 14, 12, 15, 13, 14],
  totals: { showroom: '28 500 $', garage: '14 000 $', general: '42 500 $' },
};

export const recentActivities = [
  { id: 'a1', time: 'il y a 2h', message: 'Véhicule Toyota Land Cruiser 300 vendu', type: 'sale' as const },
  { id: 'a2', time: 'il y a 4h', message: 'Paiement reçu — Facture FAC-2024-0120', type: 'payment' as const },
  { id: 'a3', time: 'il y a 5h', message: 'Nouveau véhicule ajouté au showroom — Nissan Patrol', type: 'vehicle' as const },
  { id: 'a4', time: 'il y a 6h', message: 'Ordre de travail OT-2024-0158 terminé', type: 'work' as const },
  { id: 'a5', time: 'il y a 8h', message: 'Transfert Showroom → Garage — Range Rover Sport', type: 'transfer' as const },
];

export const dashboardAlerts = [
  { id: 'al1', message: '3 factures impayées', severity: 'orange' as const },
  { id: 'al2', message: 'Stock pièces faible (12 pièces)', severity: 'red' as const },
  { id: 'al3', message: '2 rendez-vous aujourd\'hui', severity: 'orange' as const },
  { id: 'al4', message: '1 véhicule en retard de livraison', severity: 'blue' as const },
  { id: 'al5', message: 'Assurance expirant bientôt (2 véhicules)', severity: 'green' as const },
];

export const recentShowroomVehicles = [
  { id: 1, name: 'Toyota Land Cruiser 300', year: 2023, mileage: '15 000 km', price: '95 000 $', status: 'disponible' as const },
  { id: 2, name: 'Nissan Patrol', year: 2022, mileage: '20 000 km', price: '64 000 $', status: 'reserve' as const },
  { id: 3, name: 'Range Rover Sport', year: 2021, mileage: '18 000 km', price: '78 000 $', status: 'vendu' as const },
  { id: 4, name: 'Mercedes GLE 450', year: 2022, mileage: '12 500 km', price: '72 000 $', status: 'disponible' as const },
];

export const workOrders = [
  { id: 'OT-2024-0158', vehicle: 'Toyota RAV4', client: 'M. Kabila', technician: 'Alex M.', status: 'diagnostic' as const },
  { id: 'OT-2024-0155', vehicle: 'Honda CR-V', client: 'Mme. Ilunga', technician: 'Sophie K.', status: 'en_cours' as const },
  { id: 'OT-2024-0152', vehicle: 'Ford Ranger', client: 'SARL Transco', technician: 'Jean P.', status: 'attente' as const },
];

export const showroomStats = [
  { label: 'Tous les véhicules', value: '38', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { label: 'Disponibles', value: '18', color: 'text-emerald-600', bg: 'bg-emerald-50' },
  { label: 'Réservés', value: '7', color: 'text-orange-600', bg: 'bg-orange-50' },
  { label: 'Vendus', value: '13', color: 'text-brand-red', bg: 'bg-red-50' },
];
