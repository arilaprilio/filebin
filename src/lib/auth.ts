import { createHash, timingSafeEqual } from 'crypto';
import type { NextRequest } from 'next/server';
import { hasAdminSession } from '@/lib/session';

const BIN_ID_REGEX = /^[a-zA-Z0-9_-]{3,64}$/;

export function safeEqual(a: string, b: string): boolean {
  const hashA = createHash('sha256').update(a).digest();
  const hashB = createHash('sha256').update(b).digest();
  return timingSafeEqual(hashA, hashB);
}

export function isValidBinId(id: string): boolean {
  return BIN_ID_REGEX.test(id);
}

export function isAdminPasswordConfigured(): boolean {
  return Boolean(process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim().length > 0);
}

/**
 * Verify Basic auth credentials for admin API endpoints.
 * Username must be "admin", password must match ADMIN_PASSWORD env var.
 * Fails closed when ADMIN_PASSWORD is not configured.
 */
export function isAdminRequest(request: NextRequest): boolean {
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword || adminPassword.trim().length === 0) return false;

  const authHeader = request.headers.get('authorization');
  if (!authHeader) return false;

  const [scheme, encoded] = authHeader.split(' ');
  if (scheme !== 'Basic' || !encoded) return false;

  try {
    const decoded = Buffer.from(encoded, 'base64').toString();
    const idx = decoded.indexOf(':');
    if (idx === -1) return false;
    const user = decoded.slice(0, idx);
    const pass = decoded.slice(idx + 1);
    return safeEqual(user, 'admin') && safeEqual(pass, adminPassword);
  } catch {
    return false;
  }
}

export function readOwnerKey(request: NextRequest): string {
  return request.headers.get('x-owner-key') || '';
}

export function hasValidOwnerKey(request: NextRequest, ownerKey: string): boolean {
  const reqKey = readOwnerKey(request);
  return reqKey.length > 0 && ownerKey.length > 0 && safeEqual(reqKey, ownerKey);
}

/**
 * Owner check for a bin: accepts a matching X-Owner-Key OR a valid signed
 * admin session cookie. Raw Basic Auth is intentionally NOT accepted on
 * public /api/bins/* routes to prevent bypassing ADMIN_PATH and login rate limits.
 */
export function canMutateBin(request: NextRequest, ownerKey: string): boolean {
  if (hasAdminSession(request)) return true;
  return hasValidOwnerKey(request, ownerKey);
}
