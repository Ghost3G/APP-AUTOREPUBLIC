'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { useState, useEffect } from 'react';
import { apiFetch } from '@/src/lib/api';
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
  LogOut,
  Calendar,
  Maximize2,
  Receipt,
  BookOpen,
} from 'lucide-react';
import ThemeToggle from '@/components/ui/ThemeToggle';
import { useLocale } from '@/src/lib/localeContext';
import type { TranslationTree } from '@/src/lib/i18n/translations';
import { assignedSite, detectSiteFromPath, isGlobalRole, readViewSite, writeViewSite } from '@/src/lib/sites';
import { useUi } from '@/src/lib/i18n/ui';
import { useSiteCatalog } from '@/src/lib/siteCatalog';

type NavLabelKey = keyof TranslationTree['nav'];

type NavItem = {
  labelKey: NavLabelKey;
  href?: string;
  icon: typeof Home;
  key: string;
  children?: { labelKey: NavLabelKey; href: string; key: string }[];
};

const navigation: NavItem[] = [
  { labelKey: 'dashboard', href: '/dashboard', icon: Home, key: 'dashboard' },
  { labelKey: 'clients', href: '/clients', icon: Users, key: 'clients' },
  {
    labelKey: 'showroom',
    href: '/showroom',
    icon: Car,
    key: 'showroom',
    children: [
      { labelKey: 'vehicles', href: '/showroom', key: 'vehicles' },
      { labelKey: 'sales', href: '/showroom/ventes', key: 'ventes' },
      { labelKey: 'reservations', href: '/showroom/reservations', key: 'reservations' },
      { labelKey: 'documents', href: '/showroom/documents', key: 'documents' },
      { labelKey: 'expenses', href: '/depenses?site=showroom', key: 'depenses-showroom' },
    ],
  },
  { labelKey: 'garage', href: '/garage/limete', icon: Hammer, key: 'garage',
    children: [
      { labelKey: 'vehicleIntake', href: '/garage/entree', key: 'garage-entree' },
      { labelKey: 'garageLimete', href: '/garage/limete', key: 'garage-limete' },
      { labelKey: 'garageGombe', href: '/garage/gombe', key: 'garage-gombe' },
      { labelKey: 'garageLubumbashi', href: '/garage/lubumbashi', key: 'garage-lubumbashi' },
      { labelKey: 'garageKolwezi', href: '/garage/kolwezi', key: 'garage-kolwezi' },
      { labelKey: 'expenses', href: '/depenses?site=garage_limete', key: 'depenses-garage' },
    ],
  },
  { labelKey: 'appointments', href: '/rendezvous', icon: CalendarDays, key: 'rendezvous' },
  { labelKey: 'technicians', href: '/techniciens', icon: UserCheck, key: 'techniciens' },
  { labelKey: 'stock', href: '/stock', icon: Layers, key: 'stock' },
  { labelKey: 'billing', href: '/facturation', icon: FileText, key: 'facturation' },
  { labelKey: 'finances', href: '/finances', icon: Wallet, key: 'caisse' },
  { labelKey: 'dailyExpenses', href: '/depenses', icon: Receipt, key: 'depenses' },
  { labelKey: 'imports', href: '/importations', icon: Truck, key: 'importations' },
  { labelKey: 'transfers', href: '/transfers', icon: ArrowRightLeft, key: 'transfers' },
  { labelKey: 'reports', href: '/rapports', icon: BarChart3, key: 'rapports' },
  {
    labelKey: 'exploitation',
    href: '/catalogue',
    icon: BookOpen,
    key: 'exploitation',
    children: [
      { labelKey: 'catalogue', href: '/catalogue', key: 'catalogue' },
      { labelKey: 'boutique', href: '/boutique', key: 'boutique' },
      { labelKey: 'shopSales', href: '/boutique/ventes', key: 'ventes-articles' },
      { labelKey: 'receipts', href: '/encaissements', key: 'encaissements' },
      { labelKey: 'staff', href: '/personnel', key: 'personnel' },
      { labelKey: 'attendance', href: '/presences', key: 'presences' },
      { labelKey: 'mail', href: '/courrier', key: 'courrier' },
      { labelKey: 'debts', href: '/creances', key: 'creances' },
      { labelKey: 'journal', href: '/journal', key: 'journal' },
    ],
  },
  { labelKey: 'users', href: '/users', icon: Users, key: 'users' },
  { labelKey: 'settings', href: '/parametres', icon: Settings, key: 'parametres' },
];

const pageMetaKeys = [
  'dashboard',
  'clients',
  'showroom',
  'garage',
  'rendezvous',
  'techniciens',
  'stock',
  'facturation',
  'caisse',
  'importations',
  'transfers',
  'rapports',
  'depenses',
  'users',
  'parametres',
] as const;

type PageMetaKey = (typeof pageMetaKeys)[number];

function isPageMetaKey(value: string): value is PageMetaKey {
  return (pageMetaKeys as readonly string[]).includes(value);
}

const initialNotifications = [
  { id: 1, title: 'Nouveau véhicule ajouté', detail: 'Toyota RAV4 2023 - Par Admin', time: 'Il y a 5 min', href: '/showroom', read: false },
  { id: 2, title: 'Réparation terminée', detail: 'Honda Civic - Client: M. Dupont', time: 'Il y a 2 heures', href: '/garage/limete', read: false },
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
  const { t, preferences, dateLocale } = useLocale();
  const { sites } = useSiteCatalog();
  const ui = useUi();
  const [sidebarOpen, setSidebarOpen] = useState(preferences.sidebarOpen);
  const [isNarrow, setIsNarrow] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(
    active === 'showroom' ? 'showroom' : active === 'garage' || pathname.startsWith('/garage') ? 'garage' : ['catalogue', 'boutique', 'encaissements', 'personnel', 'presences', 'courrier', 'creances', 'journal'].includes(active) ? 'exploitation' : null
  );
  const [siteMode, setSiteMode] = useState<string>(preferences.defaultSite);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [sitesOpen, setSitesOpen] = useState(false);
  const [notifications, setNotifications] = useState(initialNotifications);

  useEffect(() => {
    apiFetch('dashboard')
      .then((res) => res.json())
      .then((data) => {
        const live = (data.alerts || []).map((alert: { message: string; href?: string }, index: number) => ({
          id: index + 1,
          title: alert.message,
          detail: ui.alertToday,
          time: ui.now,
          href: alert.href || '/dashboard',
          read: false,
        }));
        if (live.length) setNotifications(live);
      })
      .catch(() => {});
  }, [ui.alertToday, ui.now]);

  useEffect(() => {
    const fromPath = detectSiteFromPath(pathname);
    const remembered = isGlobalRole(user?.role) ? readViewSite() : assignedSite(user);
    const next = fromPath || remembered || preferences.defaultSite;
    setSiteMode(next);
    if (isGlobalRole(user?.role) && (fromPath || !readViewSite())) writeViewSite(next);
    if (window.matchMedia('(max-width: 1023px)').matches) {
      setSidebarOpen(false);
    } else {
      setSidebarOpen(preferences.sidebarOpen);
    }
  }, [preferences.sidebarOpen, preferences.defaultSite, pathname, user?.role]);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 1023px)');
    const apply = () => {
      setIsNarrow(mq.matches);
      if (mq.matches) setSidebarOpen(false);
    };
    apply();
    mq.addEventListener('change', apply);
    return () => mq.removeEventListener('change', apply);
  }, []);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const markAllNotificationsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const openNotification = (id: number, href: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    setNotificationsOpen(false);
    router.push(href);
  };

  const baseMeta = isPageMetaKey(active) ? t.pages[active] : { title: 'AUTO RECHANGE', subtitle: undefined };
  const breadcrumbTitle = breadcrumbs?.length ? breadcrumbs[breadcrumbs.length - 1].label : undefined;
  const meta = {
    title: title ?? breadcrumbTitle ?? baseMeta.title,
    subtitle: subtitle ?? baseMeta.subtitle,
  };
  const today = new Date().toLocaleDateString(dateLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const ownSite = assignedSite(user);

  const closeMenu = () => {
    if (isNarrow) setSidebarOpen(false);
  };

  const openSite = (site: string) => {
    if (ownSite && ownSite !== site) return;
    if (!ownSite) writeViewSite(site);
    setSiteMode(site);
    if (pathname !== '/dashboard') router.push('/dashboard');
  };

  const roleLabel =
    user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN'
      ? t.common.admin
      : user?.role === 'ADMIN_SITE'
        ? 'Admin du site'
        : user?.role === 'TECHNICIEN'
          ? ui.employee
          : user?.role?.replace(/_/g, ' ') ?? t.common.admin;

  return (
    <div className="flex min-h-screen bg-brand-canvas">
      {isNarrow && sidebarOpen ? (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-30 bg-black/50"
          onClick={() => setSidebarOpen(false)}
        />
      ) : null}
      <aside
        className={`${
          sidebarOpen ? 'max-lg:translate-x-0 lg:w-[280px]' : 'max-lg:-translate-x-full lg:w-0'
        } flex w-[min(280px,86vw)] shrink-0 flex-col overflow-hidden bg-brand-sidebar text-white transition-[width,transform] duration-200 ease-out max-lg:fixed max-lg:inset-y-0 max-lg:left-0 max-lg:z-40 lg:w-[280px]`}
      >
        <div className="border-b border-white/10 px-4 py-4">
          <img src="/logo.png" alt="AUTO RECHANGE" className="h-12 w-full object-contain object-left" />
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {navigation.map((item) => {
            if (item.key === 'users' && !hasRole(['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'])) return null;
            
            const Icon = item.icon;
            const isActive =
              item.key === active ||
              (item.key === 'showroom' && (active === 'showroom' || pathname.startsWith('/showroom'))) ||
              (item.key === 'garage' && (active === 'garage' || pathname.startsWith('/garage'))) ||
              (item.key === 'exploitation' && ['catalogue', 'boutique', 'encaissements', 'personnel', 'presences', 'courrier', 'creances', 'journal'].includes(active));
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
                    <span className="flex-1 text-left">{t.nav[item.labelKey]}</span>
                    {isExpanded ? <ChevronDown size={16} className="rtl:flip" /> : <ChevronRight size={16} className="rtl:flip" />}
                  </button>
                  {isExpanded && (
                    <div className="ml-4 mt-1 space-y-0.5 border-l border-white/10 pl-3">
                      {item.children!.map((child) => {
                        const childActive = pathname === child.href;
                        return (
                          <Link
                            key={child.key}
                            href={child.href}
                            onClick={closeMenu}
                            className={`flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${
                              childActive
                                ? 'font-semibold text-brand-red'
                                : 'text-gray-400 hover:text-white'
                            }`}
                          >
                            {childActive && <span className="h-1.5 w-1.5 rounded-full bg-brand-red" />}
                            {t.nav[child.labelKey]}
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
                onClick={closeMenu}
                className={isActive ? 'nav-item-active' : 'nav-item'}
              >
                <Icon size={18} strokeWidth={2} />
                <span>{t.nav[item.labelKey]}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 px-4 py-3">
          <button
            type="button"
            onClick={() => setSitesOpen((open) => !open)}
            className="flex w-full items-center gap-2 rounded-lg px-1 py-2 text-left"
            aria-expanded={sitesOpen}
          >
            <span className="flex-1 text-[10px] font-semibold uppercase tracking-widest text-gray-500">{t.nav.sites}</span>
            {sitesOpen ? <ChevronDown size={16} className="text-gray-400 rtl:flip" /> : <ChevronRight size={16} className="text-gray-400 rtl:flip" />}
          </button>
          {sitesOpen && (
            <div className="mt-2 space-y-2">
              {sites.map((site) => {
                const active = siteMode === site.id;
                const locked = ownSite != null && ownSite !== site.id;
                return (
                  <button
                    key={site.id}
                    type="button"
                    disabled={locked}
                    onClick={() => openSite(site.id)}
                    className={`w-full rounded-lg px-3 py-2 text-left ${active ? 'bg-[#F5C400] text-[#0C4A8A]' : 'bg-white/5 hover:bg-white/10'} ${locked ? 'cursor-default opacity-60' : ''}`}
                  >
                    <p className="text-sm font-semibold">{site.label}</p>
                    <p className={`text-[11px] ${active ? 'text-[#0C4A8A]/80' : 'text-gray-400'}`}>{site.address}</p>
                    <p className={`text-[11px] ${active ? 'text-[#0C4A8A]' : 'text-[#F5C400]'}`}>{site.phone}</p>
                  </button>
                );
              })}
            </div>
          )}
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
            <LogOut size={14} className="rtl:flip" />
            {t.nav.logout}
          </button>
        </div>
      </aside>

      {/* Main */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 border-b border-brand-border bg-brand-surface px-3 py-2 shadow-card sm:px-6 sm:py-3">
          <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSidebarOpen((o) => !o)}
            className="shrink-0 rounded-lg p-2 text-brand-muted transition hover:bg-[var(--hover-subtle)]"
            aria-label="Menu"
          >
            <Menu size={20} />
          </button>

          <div className="min-w-0 flex-1 overflow-x-auto">
            <div className="flex w-max items-center gap-1.5">
            {sites.map((site) => (
              <button
                key={site.id}
                type="button"
                onClick={() => openSite(site.id)}
                className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-semibold transition sm:px-4 sm:py-2 sm:text-sm ${
                  siteMode === site.id ? 'bg-[#F5C400] text-[#0C4A8A]' : 'border border-brand-border bg-brand-surface text-brand-muted hover:bg-[var(--hover-subtle)]'
                }`}
              >
                {site.label}
              </button>
            ))}
            </div>
          </div>

          <div className="relative flex shrink-0 items-center gap-1 sm:gap-2">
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
              <div className="absolute right-0 top-full z-30 mt-2 w-[min(20rem,calc(100vw-1.5rem))] rounded-xl border border-brand-border bg-brand-surface shadow-card-md">
                <div className="border-b border-brand-border px-4 py-3">
                  <h3 className="font-semibold text-brand-heading">{t.settings.notifications}</h3>
                </div>
                <div className="max-h-[300px] overflow-y-auto p-2">
                  {notifications.length === 0 ? (
                    <p className="p-4 text-center text-sm text-brand-muted">{t.shell.noNotifications}</p>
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
                    {t.shell.markAllRead}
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
              aria-label={ui.fullscreen}
            >
              <Maximize2 size={20} />
            </button>
            <div className="hidden h-9 w-9 items-center justify-center rounded-full bg-brand-red text-xs font-bold text-white uppercase sm:flex">
              {user?.name?.charAt(0) ?? 'A'}
            </div>
          </div>
          </div>
        </header>

        <main className="flex-1 overflow-auto p-3 sm:p-6">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-3 sm:mb-6">
            <div className="min-w-0">
              <h1 className="text-xl font-bold text-brand-heading sm:text-2xl">{meta.title}</h1>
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
              <div className="hidden items-center gap-2 rounded-lg border border-brand-border bg-brand-surface px-4 py-2 text-sm text-brand-muted sm:flex">
                <Calendar size={16} />
                <span className="capitalize">{today}</span>
              </div>
            )}
          </div>

          <div key={pathname} className="page-enter">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
