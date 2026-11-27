import { NextRequest, NextResponse } from 'next/server';

const publicRoutes = ['/auth/login', '/setup', '/access-denied'];

/** Rôles legacy → rôles harmonisés */
const ROLE_ALIASES: Record<string, string> = {
  AGENT: 'RECEPTIONNISTE',
};

const GLOBAL_ACCESS_ROLES = new Set(['SUPER_ADMIN', 'ADMIN']);

const roleBasedRoutes: Record<string, string[]> = {
  '/users': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'],
  '/dashboard': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM', 'RECEPTIONNISTE', 'TECHNICIEN', 'COMPTABLE'],
  '/clients': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_SHOWROOM', 'RECEPTIONNISTE'],
  '/garage': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE', 'TECHNICIEN', 'RECEPTIONNISTE'],
  '/showroom': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_SHOWROOM', 'RECEPTIONNISTE'],
  '/facturation': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE'],
  '/finances': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE'],
  '/depenses': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE', 'RESPONSABLE_SHOWROOM', 'RESPONSABLE_GARAGE'],
  '/stock': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE'],
  '/importations': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM'],
  '/transfers': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM'],
  '/rapports': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE'],
  '/rendezvous': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE', 'RECEPTIONNISTE'],
  '/techniciens': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_GARAGE'],
  '/parametres': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'],
  '/personnel': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE', 'RESPONSABLE_GARAGE'],
  '/presences': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE', 'RESPONSABLE_GARAGE'],
  '/encaissements': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE'],
  '/creances': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'COMPTABLE'],
  '/journal': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE'],
  '/courrier': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RECEPTIONNISTE', 'RESPONSABLE_SHOWROOM', 'RESPONSABLE_GARAGE'],
  '/boutique': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_SHOWROOM', 'RESPONSABLE_GARAGE', 'RECEPTIONNISTE'],
  '/catalogue': ['SUPER_ADMIN', 'ADMIN', 'ADMIN_SITE', 'RESPONSABLE_SHOWROOM', 'RESPONSABLE_GARAGE', 'RECEPTIONNISTE', 'TECHNICIEN', 'COMPTABLE'],
};

function normalizeRole(raw: string | undefined): string {
  const upper = String(raw ?? '').toUpperCase().trim().replace(/\s+/g, '_');
  return ROLE_ALIASES[upper] || upper;
}

function decodeJwtPayload(token: string): { role?: string; site?: string } | null {
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = atob(base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '='));
    return JSON.parse(json) as { role?: string; site?: string };
  } catch {
    return null;
  }
}

function redirectToLogin(request: NextRequest) {
  const res = NextResponse.redirect(new URL('/auth/login', request.url));
  res.cookies.set('auth_token', '', { path: '/', maxAge: 0, httpOnly: true });
  return res;
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (/\.(png|jpe?g|webp|svg|ico|js|webmanifest|json|txt|woff2?)$/i.test(pathname)) {
    return NextResponse.next();
  }

  const cleaned = pathname.replace(/\.+$/, '');
  if (cleaned !== pathname && cleaned.length > 0) {
    const url = request.nextUrl.clone();
    url.pathname = cleaned;
    return NextResponse.redirect(url);
  }

  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  const token = request.cookies.get('auth_token')?.value;

  if (!token) {
    return redirectToLogin(request);
  }

  const payload = decodeJwtPayload(token);
  const role = normalizeRole(payload?.role);

  if (!role) {
    return redirectToLogin(request);
  }

  if (GLOBAL_ACCESS_ROLES.has(role)) {
    return NextResponse.next();
  }

  for (const [route, allowedRoles] of Object.entries(roleBasedRoutes)) {
    if (pathname.startsWith(route)) {
      const allowed = allowedRoles.map(normalizeRole);
      if (!allowed.includes(role)) {
        return NextResponse.redirect(new URL('/access-denied', request.url));
      }
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
