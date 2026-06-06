import type { Vehicle, RepairTicket } from '@/types';

/** Base URL backend — configurable via NEXT_PUBLIC_API_URL */
export const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3333';

export function apiUrl(path: string): string {
  const cleanPath = path.replace(/^\//, '');
  return `${API_BASE.replace(/\/$/, '')}/${cleanPath}`;
}

export async function apiFetch(path: string, init?: RequestInit) {
  return fetch(apiUrl(path), init);
}

export async function fetchDashboardData() {
  const response = await apiFetch('dashboard');
  return response.json();
}

export async function fetchShowroomVehicles(): Promise<Vehicle[]> {
  const response = await apiFetch('vehicles');
  return response.json();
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

export type DailyExpenseSite = 'showroom' | 'garage';

export type DailyExpense = {
  id: number;
  reference: string;
  site: DailyExpenseSite;
  category: string;
  amount: number;
  description: string;
  date: string;
};

export type DailyExpenseSummary = {
  showroom: { gross: number; expenses: number; todayExpenses: number; net: number };
  garage: { gross: number; expenses: number; todayExpenses: number; net: number };
  general: { gross: number; expenses: number; todayExpenses: number; net: number };
};

export async function fetchDailyExpenses(site?: DailyExpenseSite | 'all') {
  const query = site && site !== 'all' ? `?site=${site}` : '';
  const response = await apiFetch(`daily-expenses${query}`);
  if (!response.ok) throw new Error('Impossible de charger les dépenses');
  return response.json();
}

export async function fetchDailyExpenseSummary() {
  const response = await apiFetch('daily-expenses/summary');
  if (!response.ok) throw new Error('Impossible de charger le résumé des dépenses');
  return response.json();
}
