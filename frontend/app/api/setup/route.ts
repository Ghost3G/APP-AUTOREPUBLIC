import { NextResponse } from 'next/server';

import { API_BASE } from '@/src/lib/api';

export async function POST() {
  try {
    const response = await fetch(`${API_BASE}/setup`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      return NextResponse.json(
        { message: 'Erreur lors de l\'initialisation' },
        { status: response.status }
      );
    }

    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    console.error('Setup error:', error);
    return NextResponse.json(
      { message: 'Erreur serveur' },
      { status: 500 }
    );
  }
}
