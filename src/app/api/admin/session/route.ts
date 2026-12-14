import { NextRequest, NextResponse } from 'next/server';
import { isAdminPasswordConfigured, isAdminRequest } from '@/lib/auth';
import {
  createSessionToken,
  sessionCookieOptions,
  ADMIN_COOKIE_NAME,
} from '@/lib/session';
import {
  checkAdminLoginRateLimit,
  recordAdminLoginFailure,
  clearAdminLoginFailures,
  rateLimitedResponse,
} from '@/lib/rateLimit';

export async function POST(request: NextRequest) {
  if (!isAdminPasswordConfigured()) {
    return NextResponse.json(
      { error: 'ADMIN_PASSWORD belum dikonfigurasi di server.' },
      { status: 503 }
    );
  }

  const rateStatus = await checkAdminLoginRateLimit(request);
  if (rateStatus.limited) {
    return rateLimitedResponse(rateStatus.retryAfter);
  }

  if (!isAdminRequest(request)) {
    const updated = await recordAdminLoginFailure(request);
    if (updated.limited) {
      return rateLimitedResponse(updated.retryAfter);
    }
    return NextResponse.json(
      { error: 'Unauthorized', remainingAttempts: updated.remaining },
      { status: 401 }
    );
  }

  await clearAdminLoginFailures(request);
  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE_NAME, createSessionToken(), sessionCookieOptions());
  return res;
}

export async function DELETE() {
  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', { ...sessionCookieOptions(), maxAge: 0 });
  return res;
}
