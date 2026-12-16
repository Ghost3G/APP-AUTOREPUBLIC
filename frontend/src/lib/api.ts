import type { Vehicle, RepairTicket } from '@/types';
import { isShowroomVehicle } from '@/src/lib/vehicleFilters';
import { readViewSite } from '@/src/lib/sites';

/**
 * Base URL backend Express.
 * Serveur : API_URL (runtime Render) puis NEXT_PUBLIC_API_URL.
 * Navigateur (Socket.IO) : NEXT_PUBLIC_API_URL (inliné au build).
 */
export const API_BASE =
  (typeof window === 'undefined'
    ? process.env.API_URL || process.env.NEXT_PUBLIC_API_URL
    : process.env.NEXT_PUBLIC_API_URL) || 'http://localhost:3333';

/** Chemin proxy same-origin — le cookie httpOnly est injecté côté serveur */
export function apiUrl(path: string): string {
  const cleanPath = path.replace(/^\//, '');
  return `/api/backend/${cleanPath}`;
}

export async function apiFetch(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers);
  const view = readViewSite();
  if (view) headers.set('X-View-Site', view);
  return fetch(apiUrl(path), {
    credentials: 'include',
    ...init,
    headers,
  });
}

export async function fetchDashboardData() {
  const response = await apiFetch('dashboard');
  if (!response.ok) throw new Error('Impossible de charger le dashboard');
  return response.json();
}

export async function fetchShowroomStats() {
  const response = await apiFetch('showroom/stats');
  if (!response.ok) throw new Error('Impossible de charger les stats showroom');
  return response.json() as Promise<{
    total: number;
    disponible: number;
    reserve: number;
    vendu: number;
  }>;
}

export async function fetchGarageStats(garageSite: string) {
  const response = await apiFetch(`garage/stats?garage_site=${encodeURIComponent(garageSite)}`);
  if (!response.ok) throw new Error('Impossible de charger les stats garage');
  return response.json() as Promise<{
    repairsEnCours: number;
    technicians: number;
    ready: number;
    site: string;
  }>;
}

export async function fetchShowroomVehicles(): Promise<Vehicle[]> {
  const response = await apiFetch('vehicles');
  const data = await response.json();
  return (Array.isArray(data) ? data : []).filter(isShowroomVehicle);
}

export async function fetchGarageTickets(): Promise<RepairTicket[]> {
  const response = await apiFetch('repairs');
  return response.json();
}

export async function fetchInvoices() {
  const response = await apiFetch('invoices');
  return response.json();
}

export async function fetchDocuments() {
  const response = await apiFetch('documents');
  return response.json();
}

export async function fetchStats() {
  const response = await apiFetch('stats');
  return response.json();
}

export async function fetchRevenueChart() {
  const response = await apiFetch('dashboard/revenue-chart');
  return response.json();
}

export type DailyExpenseSite = 'showroom' | 'garage_limete' | 'garage_gombe' | 'garage_lubumbashi' | 'garage_kolwezi';

export type DailyExpense = {
  id: number;
  reference: string;
  site: DailyExpenseSite | 'garage';
  category: string;
  amount: number;
  description: string;
  date: string;
};

export type DailyExpenseSummary = {
  showroom: { gross: number; expenses: number; todayExpenses: number; net: number };
  garage_limete: { gross: number; expenses: number; todayExpenses: number; net: number };
  garage_gombe: { gross: number; expenses: number; todayExpenses: number; net: number };
  garage: { gross: number; expenses: number; todayExpenses: number; net: number };
  general: { gross: number; expenses: number; todayExpenses: number; net: number };
};

type SiteStats = DailyExpenseSummary['showroom'];

const emptySiteStats: SiteStats = { gross: 0, expenses: 0, todayExpenses: 0, net: 0 };

/** Compatibilité ancienne API (showroom + garage unique) */
export function normalizeDailyExpenseSummary(raw: Record<string, SiteStats | undefined>): DailyExpenseSummary {
  const showroom = raw.showroom ?? emptySiteStats;
  const general = raw.general ?? emptySiteStats;
  const garage = raw.garage ?? emptySiteStats;

  if (raw.garage_limete && raw.garage_gombe) {
    return {
      showroom,
      garage_limete: raw.garage_limete,
      garage_gombe: raw.garage_gombe,
      garage: raw.garage ?? emptySiteStats,
      general,
    };
  }

  return {
    showroom,
    garage_limete: raw.garage_limete ?? garage,
    garage_gombe: raw.garage_gombe ?? emptySiteStats,
    garage,
    general,
  };
}

export async function fetchDailyExpenses(site?: string | 'all') {
  const query = site && site !== 'all' ? `?site=${encodeURIComponent(site)}` : '';
  const response = await apiFetch(`daily-expenses${query}`);
  if (!response.ok) throw new Error('Impossible de charger les dépenses');
  const list = await response.json();
  if (!Array.isArray(list)) return [];
  if (!site || site === 'all') return list;
  return list.filter(
    (item: DailyExpense) =>
      item.site === site ||
      (site === 'garage_limete' && (item.site === 'garage' || !item.site))
  );
}

export async function fetchDailyExpenseSummary() {
  const response = await apiFetch('daily-expenses/summary');
  if (!response.ok) throw new Error('Impossible de charger le résumé des dépenses');
  const raw = await response.json();
  return normalizeDailyExpenseSummary(raw);
}

export async function convertProformaToInvoice(id: number) {
  const response = await apiFetch(`invoices/${id}/convert`, { method: 'POST' });
  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.error || 'Conversion impossible');
  }
  return response.json();
}
