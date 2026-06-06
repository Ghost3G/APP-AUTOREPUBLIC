import { NextRequest, NextResponse } from 'next/server';

import { API_BASE } from '@/src/lib/api';

export async function POST(request: NextRequest) {
  try {
    const token =
      request.cookies.get('auth_token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '');

    if (token) {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      }).catch(() => undefined);
    }

    const res = NextResponse.json({ message: 'Déconnexion réussie' });
    res.cookies.set('auth_token', '', { path: '/', maxAge: 0 });
    res.cookies.set('auth_user', '', { path: '/', maxAge: 0 });
    return res;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { message: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
