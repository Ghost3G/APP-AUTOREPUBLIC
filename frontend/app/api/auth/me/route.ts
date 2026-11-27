import { NextRequest, NextResponse } from 'next/server';

import { API_BASE } from '@/src/lib/api';

export async function GET(request: NextRequest) {
  try {
    const token =
      request.cookies.get('auth_token')?.value ||
      request.headers.get('Authorization')?.replace('Bearer ', '');

    if (!token) {
      return NextResponse.json({ message: 'Non authentifié' }, { status: 401 });
    }

    const response = await fetch(`${API_BASE}/auth/me`, {
      headers: { Authorization: `Bearer ${token}` },
    });

    if (!response.ok) {
      return NextResponse.json({ message: 'Session invalide' }, { status: 401 });
    }

    const data = await response.json();
    const user = data.user ?? data.data;

    return NextResponse.json({ user, token });
  } catch (error) {
    console.error('Auth me error:', error);
    return NextResponse.json({ message: 'Erreur serveur' }, { status: 500 });
  }
}
