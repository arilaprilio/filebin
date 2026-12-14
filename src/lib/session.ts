import { NextRequest } from 'next/server';
import { createHmac, timingSafeEqual } from 'crypto';

const COOKIE_NAME = 'filebin_admin';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

function secret(): string | null {
  const pw = process.env.ADMIN_PASSWORD;
  return pw && pw.trim().length > 0 ? pw : null;
}

function sign(payload: string, key: string): string {
  return createHmac('sha256', key).update(payload).digest('hex');
}

/** Create a signed session token: "<expiresAt>.<hmac>" */
export function createSessionToken(): string {
  const key = secret();
  if (!key) throw new Error('ADMIN_PASSWORD belum dikonfigurasi');
  const expiresAt = String(Date.now() + SESSION_TTL_MS);
  return `${expiresAt}.${sign(expiresAt, key)}`;
}

/** Verify a session token from the cookie. Returns true when valid & unexpired. */
export function verifySessionToken(token: string | undefined | null): boolean {
  const key = secret();
  if (!key || !token) return false;

  const [expiresAt, sig] = token.split('.');
  if (!expiresAt || !sig) return false;

  const expected = sign(expiresAt, key);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;

  return Number(expiresAt) > Date.now();
}

/** Read + verify the admin session cookie from a request. */
export function hasAdminSession(request: NextRequest): boolean {
  return verifySessionToken(request.cookies.get(COOKIE_NAME)?.value);
}

/** Cookie options for setting the admin session. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_TTL_MS / 1000,
  };
}

export const ADMIN_COOKIE_NAME = COOKIE_NAME;
