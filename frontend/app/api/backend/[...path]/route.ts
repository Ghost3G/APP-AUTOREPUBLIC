import { NextRequest, NextResponse } from 'next/server';
import { API_BASE } from '@/src/lib/api';

type RouteContext = { params: { path: string[] } };

async function proxyRequest(request: NextRequest, context: RouteContext) {
  const path = context.params.path.join('/');
  const token = request.cookies.get('auth_token')?.value;
  const url = new URL(request.url);
  const target = `${API_BASE.replace(/\/$/, '')}/${path}${url.search}`;

  const headers: Record<string, string> = {};
  const contentType = request.headers.get('content-type');
  if (contentType) headers['Content-Type'] = contentType;
  if (token) headers.Authorization = `Bearer ${token}`;
  const viewSite = request.headers.get('x-view-site');
  if (viewSite) headers['X-View-Site'] = viewSite;

  const init: RequestInit = {
    method: request.method,
    headers,
  };

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    init.body = await request.text();
  }

  try {
    const response = await fetch(target, init);
    const body = await response.text();
    return new NextResponse(body, {
      status: response.status,
      headers: {
        'Content-Type': response.headers.get('content-type') || 'application/json',
      },
    });
  } catch (error) {
    console.error('Backend proxy error:', error);
    return NextResponse.json({ error: 'Backend indisponible' }, { status: 502 });
  }
}

export async function GET(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function POST(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PUT(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  return proxyRequest(request, context);
}
