import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getAdminPath } from '@/lib/adminPath';

export function proxy(request: NextRequest) {
  const adminPath = getAdminPath();
  if (adminPath === 'admin') {
    return NextResponse.next();
  }

  const { pathname, search } = request.nextUrl;

  // Hide default admin API when a custom ADMIN_PATH is configured
  if (pathname === '/api/admin' || pathname.startsWith('/api/admin/')) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  // Hide default /admin UI page by rewriting to a non-existent route (renders 404)
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return NextResponse.rewrite(new URL('/__not_found__', request.url));
  }

  const customPage = `/${adminPath}`;
  const customApi = `${customPage}/api`;

  // Rewrite /<ADMIN_PATH>/api/* -> /api/admin/*
  if (pathname === customApi || pathname.startsWith(`${customApi}/`)) {
    const suffix = pathname.slice(customApi.length);
    return NextResponse.rewrite(new URL(`/api/admin${suffix}${search}`, request.url));
  }

  // Rewrite /<ADMIN_PATH> -> /admin
  if (pathname === customPage || pathname === `${customPage}/`) {
    return NextResponse.rewrite(new URL(`/admin${search}`, request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|favicon\\.svg|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
