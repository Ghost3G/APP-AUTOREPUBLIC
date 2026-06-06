import { NextRequest, NextResponse } from 'next/server';

const publicRoutes = ['/auth/login', '/setup', '/access-denied'];

const roleBasedRoutes: Record<string, string[]> = {
  '/users': ['SUPER_ADMIN', 'ADMIN'],
  '/dashboard': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM', 'RECEPTIONNISTE', 'TECHNICIEN', 'COMPTABLE'],
  '/clients': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_SHOWROOM', 'RECEPTIONNISTE'],
  '/garage': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE', 'TECHNICIEN'],
  '/showroom': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_SHOWROOM'],
  '/facturation': ['SUPER_ADMIN', 'ADMIN', 'COMPTABLE'],
  '/finances': ['SUPER_ADMIN', 'ADMIN', 'COMPTABLE'],
  '/depenses': ['SUPER_ADMIN', 'ADMIN', 'COMPTABLE', 'RESPONSABLE_SHOWROOM', 'RESPONSABLE_GARAGE'],
  '/stock': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE'],
  '/importations': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM'],
  '/transfers': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE', 'RESPONSABLE_SHOWROOM'],
  '/rapports': ['SUPER_ADMIN', 'ADMIN', 'COMPTABLE'],
  '/rendezvous': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE', 'RECEPTIONNISTE'],
  '/techniciens': ['SUPER_ADMIN', 'ADMIN', 'RESPONSABLE_GARAGE'],
  '/parametres': ['SUPER_ADMIN', 'ADMIN'],
};

function parseAuthUser(raw: string) {
  try {
    const user = JSON.parse(decodeURIComponent(raw)) as { role?: string };
    if (user.role) user.role = user.role.toUpperCase();
    return user;
  } catch {
    return JSON.parse(raw) as { role?: string };
  }
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (publicRoutes.some((route) => pathname.startsWith(route))) {
    return NextResponse.next();
  }

  const token = request.cookies.get('auth_token')?.value;
  const userStr = request.cookies.get('auth_user')?.value;

  if (!token || !userStr) {
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }

  try {
    const user = parseAuthUser(userStr);

    for (const [route, allowedRoles] of Object.entries(roleBasedRoutes)) {
      if (pathname.startsWith(route)) {
        const role = String(user.role ?? '').toUpperCase();
        if (!allowedRoles.includes(role)) {
          return NextResponse.redirect(new URL('/access-denied', request.url));
        }
      }
    }

    return NextResponse.next();
  } catch (error) {
    console.error('Erreur lors du parsing du user:', error);
    return NextResponse.redirect(new URL('/auth/login', request.url));
  }
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};
