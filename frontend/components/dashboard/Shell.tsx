'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { useAuth } from '@/src/lib/authContext';
import {
  Home,
  Car,
  Hammer,
  FileText,
  Truck,
  Layers,
  Users,
  CalendarDays,
  UserCheck,
  ArrowRightLeft,
  BarChart3,
  Settings,
  Bell,
  Menu,
  ChevronDown,
  ChevronRight,
  Wallet,
  Store,
  LogOut,
  Calendar,
  Maximize2,
  Receipt,
} from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';

type NavItem = {
  label: string;
  href?: string;
  icon: typeof Home;
  key: string;
  children?: { label: string; href: string; key: string }[];
};

const navigation: NavItem[] = [
  { label: 'Tableau de bord', href: '/dashboard', icon: Home, key: 'dashboard' },
  { label: 'Clients', href: '/clients', icon: Users, key: 'clients' },
  {
    label: 'Showroom',
    href: '/showroom',
    icon: Car,
    key: 'showroom',
    children: [
      { label: 'Véhicules', href: '/showroom', key: 'vehicles' },
      { label: 'Ventes', href: '/showroom/ventes', key: 'ventes' },
      { label: 'Réservations', href: '/showroom/reservations', key: 'reservations' },
      { label: 'Documents', href: '/showroom/documents', key: 'documents' },
      { label: 'Dépenses', href: '/depenses?site=showroom', key: 'depenses-showroom' },
    ],
  },
  { label: 'Garage / Atelier', href: '/garage', icon: Hammer, key: 'garage' },
  { label: 'Rendez-vous', href: '/rendezvous', icon: CalendarDays, key: 'rendezvous' },
  { label: 'Techniciens', href: '/techniciens', icon: UserCheck, key: 'techniciens' },
  { label: 'Stock pièces', href: '/stock', icon: Layers, key: 'stock' },
  { label: 'Devis & Facturation', href: '/facturation', icon: FileText, key: 'facturation' },
  { label: 'Caisse & Finances', href: '/finances', icon: Wallet, key: 'caisse' },
  { label: 'Dépenses journalières', href: '/depenses', icon: Receipt, key: 'depenses' },
  { label: 'Importation', href: '/importations', icon: Truck, key: 'importations' },
  { label: 'Transferts entre sites', href: '/transfers', icon: ArrowRightLeft, key: 'transfers' },
  { label: 'Rapports', href: '/rapports', icon: BarChart3, key: 'rapports' },
  { label: 'Utilisateurs', href: '/users', icon: Users, key: 'users' },
  { label: 'Paramètres', href: '/parametres', icon: Settings, key: 'parametres' },
];

const pageMeta: Record<string, { title: string; subtitle?: string }> = {
  dashboard: { title: 'Tableau de bord', subtitle: "Vue d'ensemble de l'activité de AUTO REPUBLIC" },
  clients: { title: 'Clients', subtitle: 'Liste et suivi des clients' },
  showroom: { title: 'Showroom', subtitle: 'Véhicules en vente et activité showroom' },
  garage: { title: 'Garage / Atelier', subtitle: 'Suivi des opérations et réparations' },
  rendezvous: { title: 'Rendez-vous', subtitle: 'Agenda des visites et réceptions' },
  techniciens: { title: 'Techniciens', subtitle: 'Équipe atelier et charge de travail' },
  stock: { title: 'Stock pièces', subtitle: 'Inventaire des pièces détachées' },
  facturation: { title: 'Devis & Facturation', subtitle: 'Factures et devis clients' },
  caisse: { title: 'Caisse & Finances', subtitle: 'Encaissements, décaissements et solde' },
  importations: { title: 'Importation', subtitle: 'Suivi des livraisons et arrivages' },
  transfers: { title: 'Transferts entre sites', subtitle: 'Mouvements Showroom ↔ Garage' },
  rapports: { title: 'Rapports financiers', subtitle: 'Performance globale Showroom et Garage' },
  depenses: { title: 'Dépenses journalières', subtitle: 'Déduites des entrées Showroom et Garage' },
  users: { title: 'Utilisateurs', subtitle: 'Comptes, rôles et accès' },
  parametres: { title: 'Paramètres', subtitle: 'Configuration entreprise et affichage' },
};

const initialNotifications = [
  { id: 1, title: 'Nouveau véhicule ajouté', detail: 'Toyota RAV4 2023 - Par Admin', time: 'Il y a 5 min', href: '/showroom', read: false },
  { id: 2, title: 'Réparation terminée', detail: 'Honda Civic - Client: M. Dupont', time: 'Il y a 2 heures', href: '/garage', read: false },
  { id: 3, title: 'Facture en attente', detail: 'Facture FAC-2024-0126 générée', time: 'Il y a 1 jour', href: '/facturation', read: false },
];

export default function DashboardShell({
  children,
  active,
  breadcrumbs,
  title,
  subtitle,
}: {
  children: ReactNode;
  active: string;
  breadcrumbs?: { label: string; href?: string }[];
  title?: string;
  subtitle?: string;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, logout, hasRole } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expanded, setExpanded] = useState<string | null>(active === 'showroom' ? 'showroom' : null);
  const [siteMode, setSiteMode] = useState<'showroom' | 'garage'>('showroom');
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const openNotification = (id: number, href: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setNotificationsOpen(false);
    router.push(href);
  };

  const baseMeta = pageMeta[active] ?? { title: 'AUTO REPUBLIC MANAGER' };
  const breadcrumbTitle = breadcrumbs?.length ? breadcrumbs[breadcrumbs.length - 1].label : undefined;
  const meta = {
    title: title ?? breadcrumbTitle ?? baseMeta.title,
    subtitle: subtitle ?? baseMeta.subtitle,
  };
  const today = new Date().toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const roleLabel =
    user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
      ? 'Administrateur'
      : user?.role?.replace(/_/g, ' ') ?? 'Administrateur';

  return (
    <div className="flex min-h-screen bg-brand-canvas">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-[280px]' : 'w-0'
        } flex shrink-0 flex-col overflow-hidden bg-brand-sidebar text-white transition-all duration-200`}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-5">
          <div className="flex h-12 w-auto shrink-0 items-center justify-center rounded bg-white p-1 shadow-sm">
            <img src="/logo.png" alt="Auto Republic Logo" className="h-full w-auto object-contain" />
          </div>
          <div className="min-w-0 leading-tight">
            <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gray-400">Auto Republic</p>
            <p className="text-lg font-bold tracking-tight">MANAGER</p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {navigation.map((item) => {
            if (item.key === 'users' && !hasRole(['SUPER_ADMIN', 'ADMIN'])) return null;
            
            const Icon = item.icon;
            const isActive =
              item.key === active ||
              (item.key === 'showroom' && (active === 'showroom' || pathname.startsWith('/showroom')));
            const hasChildren = !!item.children?.length;
            const isExpanded = expanded === item.key;

            if (hasChildren) {
              return (
                <div key={item.key}>
                  <button
                    type="button"
                    onClick={() => setExpanded(isExpanded ? null : item.key)}
                    className={isActive ? 'nav-item-active w-full' : 'nav-item w-full'}
                  >
                    <Icon size={18} strokeWidth={2} />
                    <span className="flex-1 text-left">{item.label}</span>
                    {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                  </button>
                  {isExpanded && (
                    <div className="ml-4 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                      {item.children!.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <Link
                            key={child.key}
                            href={child.href}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                              childActive
                                ? 'font-semibold text-brand-red'
                                : 'text-gray-400 hover:text-white'
                            }`}
                          >
                            {childActive && <span className="h-1.5 w-1.5 rounded-full bg-brand-red" />}
                            {child.label}
                          </Link>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={item.key}
                href={item.href!}
                className={isActive ? 'nav-item-active' : 'nav-item'}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-4">
          <p className="mb-3 text-[10px] font-semibold uppercase tracking-widest text-gray-500">Sites</p>
          <div className="space-y-2">
            <div className="rounded-lg bg-white/5 px-3 py-2.5">
              <div className="flex items-start gap-2">
                <Store className="mt-0.5 h-4 w-4 shrink-0 text-brand-red" />
                <div>
                  <p className="text-sm font-semibold">Showroom</p>
                  <p className="text-[11px] text-gray-500">123 Av. Commandement, Gombe, Kinshasa</p>
                </div>
              </div>
            </div>
            <div className="rounded-lg bg-white/5 px-3 py-2.5">
              <div className="flex items-start gap-2">
                <Hammer className="mt-0.5 h-4 w-4 shrink-0 text-blue-400" />
                <div>
                  <p className="text-sm font-semibold">Garage / Atelier</p>
                  <p className="text-[11px] text-gray-500">456 Av. By Pass, Limete, Kinshasa</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-600 text-sm font-bold">
              {user?.name?.charAt(0) ?? 'A'}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">{user?.name ?? 'Admin'}</p>
              <p className="truncate text-xs text-gray-500">{roleLabel}</p>
            </div>
            <ChevronDown size={16} className="text-gray-500" />
          </div>
          <button
            type="button"
            onClick={() => {
              logout();
              router.push('/auth/login');
            }}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg py-2 text-xs text-gray-400 transition hover:bg-white/5 hover:text-white"
          >
            <LogOut size={14} />
            Déconnexion
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-brand-border bg-brand-surface px-6 py-3 shadow-card">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="rounded-lg p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)]"
            aria-label="Menu"
          >
            <Menu size={20} />
          </button>

          <div className="hidden items-center gap-2 md:flex">
            <button
              type="button"
              onClick={() => {
                setSiteMode('showroom');
                router.push('/showroom');
              }}
              className={`rounded-lg px-6 py-2 text-sm font-semibold transition ${
                siteMode === 'showroom' ? 'bg-brand-red text-white' : 'border border-brand-border bg-brand-surface text-brand-muted hover:bg-[var(--hover-subtle)]'
              }`}
            >
              Showroom
            </button>
            <button
              type="button"
              onClick={() => {
                setSiteMode('garage');
                router.push('/garage');
              }}
              className={`rounded-lg px-6 py-2 text-sm font-semibold transition ${
                siteMode === 'garage' ? 'bg-brand-red text-white' : 'border border-brand-border bg-brand-surface text-brand-muted hover:bg-[var(--hover-subtle)]'
              }`}
            >
              Garage
            </button>
          </div>

          <div className="relative flex items-center gap-2">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setNotificationsOpen(!notificationsOpen)}
              className="relative rounded-lg p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)]"
              aria-label="Notifications"
            >
              <Bell size={20} />
              {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand-red text-[10px] font-bold text-white">
                {unreadCount}
              </span>
              )}
            </button>
            
            {notificationsOpen && (
              <div className="absolute right-12 top-full mt-2 w-80 rounded-xl border border-brand-border bg-brand-surface shadow-card-md">
                <div className="border-b border-brand-border px-4 py-3">
                  <h3 className="font-semibold text-brand-heading">Notifications</h3>
                </div>
                <div className="max-h-[300px] overflow-y-auto p-2">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-center text-sm text-brand-muted">Aucune notification</p>
                  ) : (
                    notifications.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => openNotification(item.id, item.href)}
                        className={`mb-1 w-full rounded-lg p-3 text-left transition hover:bg-[var(--hover-subtle)] ${
                          item.read ? 'opacity-60' : ''
                        }`}
                      >
                        <p className="text-sm font-medium text-brand-heading">{item.title}</p>
                        <p className="mt-1 text-xs text-brand-muted">{item.detail}</p>
                        <p className="mt-1 text-[10px] text-brand-muted opacity-70">{item.time}</p>
                      </button>
                    ))
                  )}
                </div>
                <div className="border-t border-brand-border p-2">
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    disabled={unreadCount === 0}
                    className="w-full rounded-lg py-2 text-sm font-medium text-brand-red transition hover:bg-[var(--hover-subtle)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Tout marquer comme lu
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                if (!document.fullscreenElement) {
                  document.documentElement.requestFullscreen().catch(err => console.log(err));
                } else {
                  document.exitFullscreen();
                }
              }}
              className="hidden rounded-lg p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)] sm:block"
              aria-label="Plein écran"
            >
              <Maximize2 size={20} />
            </button>
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-red text-xs font-bold text-white uppercase">
              {user?.name?.charAt(0) ?? 'A'}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-brand-heading">{meta.title}</h1>
              {meta.subtitle && <p className="mt-1 text-sm text-brand-muted">{meta.subtitle}</p>}
              {breadcrumbs && breadcrumbs.length > 1 && (
                <p className="mt-2 text-sm text-brand-muted">
                  {breadcrumbs.map((crumb, i) => (
                    <span key={crumb.label}>
                      {i > 0 && <span className="mx-1.5 text-gray-400">›</span>}
                      {crumb.href ? (
                        <Link href={crumb.href} className="hover:text-brand-red">
                          {crumb.label}
                        </Link>
                      ) : (
                        <span className="text-brand-heading">{crumb.label}</span>
                      )}
                    </span>
                  ))}
                </p>
              )}
            </div>
            {active === 'dashboard' && (
              <div className="flex items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-4 py-2 text-sm text-brand-muted">
                <Calendar size={16} />
                <span className="capitalize">{today}</span>
              </div>
            )}
          </div>

          {children}
        </main>
      </div>
    </div>
  );
}
