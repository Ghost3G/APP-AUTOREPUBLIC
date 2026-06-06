import { NextRequest, NextResponse } from 'next/server';
import type { AuthResponse } from '@/src/lib/auth';
import type { AuthUser, UserRole } from '@/src/lib/authContext';

import { API_BASE } from '@/src/lib/api';
const COOKIE_MAX_AGE = 60 * 60 * 24 * 7;

function normalizeUser(raw: Record<string, unknown>): AuthUser {
  const role = String(raw.role ?? 'ADMIN').toUpperCase() as UserRole;
  const site =
    (raw.site_affectation as AuthUser['site_affectation']) ||
    (raw.site as AuthUser['site_affectation']) ||
    'Tous';

  return {
    id: Number(raw.id ?? 1),
    name: String(raw.name ?? 'Admin'),
    email: String(raw.email ?? ''),
    role,
    site_affectation: site,
  };
}

export async function POST(request: NextRequest) {
  try {
    const { email, password } = await request.json();

    if (!email || !password) {
      return NextResponse.json(
        { message: 'Email et mot de passe requis' },
        { status: 400 }
      );
    }

    const response = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      let message = 'Identifiants incorrects';
      try {
        const errorData = await response.json();
        message = errorData.error || errorData.message || message;
      } catch {
        // ignore parse errors
      }
      return NextResponse.json({ message }, { status: 401 });
    }

    const data = await response.json();
    const payload = data.data ?? data;
    const user = normalizeUser(payload.user ?? {});
    const token = (payload.token ?? payload.data?.token) as string;

    const res = NextResponse.json({
      user,
      token,
      type: 'bearer',
    } satisfies AuthResponse);
    res.cookies.set('auth_token', token, {
      path: '/',
      maxAge: COOKIE_MAX_AGE,
      sameSite: 'lax',
      httpOnly: false,
    });
    res.cookies.set('auth_user', JSON.stringify(user), {
      path: '/',
      maxAge: COOKIE_MAX_AGE,
      sameSite: 'lax',
      httpOnly: false,
    });

    return res;
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { message: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
