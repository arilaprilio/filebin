import { createHash } from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { isAdminRequest } from '@/lib/auth';
import { hasAdminSession } from '@/lib/session';

const RATE_LIMIT_COLLECTION = 'rate_limits';

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

export interface RateLimitStatus {
  limited: boolean;
  remaining: number;
  retryAfter: number;
}

const memoryStore = new Map<string, RateLimitEntry>();
const publicMemoryStore = new Map<string, RateLimitEntry>();

function parsePositiveInt(raw: string | undefined, fallback: number): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function maxAttempts(): number {
  return parsePositiveInt(process.env.ADMIN_LOGIN_MAX_ATTEMPTS, 5);
}

function windowMs(): number {
  const parsed = Number(process.env.ADMIN_LOGIN_WINDOW_MINUTES);
  const minutes = Number.isFinite(parsed) && parsed > 0 ? parsed : 15;
  return Math.round(minutes * 60 * 1000);
}

function getClientIp(request: NextRequest): string {
  const cfIp = request.headers.get('cf-connecting-ip');
  if (cfIp) return cfIp.trim();

  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  return 'unknown';
}

function keyForRequest(request: NextRequest, scope = 'admin_login'): string {
  const ip = getClientIp(request);
  const digest = createHash('sha256').update(`${scope}:${ip}`).digest('hex').slice(0, 24);
  return `${scope}_${digest}`;
}

function pruneMemory(now: number) {
  if (memoryStore.size < 200) return;
  for (const [key, entry] of memoryStore) {
    if (entry.resetAt <= now) memoryStore.delete(key);
  }
}

async function readEntry(key: string, now: number): Promise<RateLimitEntry | null> {
  const cached = memoryStore.get(key);
  if (cached && cached.resetAt > now) {
    // Also check Firestore when cached count is still below threshold,
    // so attempts distributed across isolates are counted.
    if (cached.count >= maxAttempts()) return cached;
  }

  try {
    const snap = await db.collection(RATE_LIMIT_COLLECTION).doc(key).get();
    if (snap.exists) {
      const data = snap.data() as Partial<RateLimitEntry> | undefined;
      if (data && typeof data.count === 'number' && typeof data.resetAt === 'number' && data.resetAt > now) {
        const merged: RateLimitEntry = {
          count: Math.max(data.count, cached && cached.resetAt > now ? cached.count : 0),
          resetAt: Math.max(data.resetAt, cached && cached.resetAt > now ? cached.resetAt : 0),
        };
        memoryStore.set(key, merged);
        return merged;
      }
    }
  } catch {
    // Fall back to in-memory tracking if Firestore is unreachable.
  }

  return cached && cached.resetAt > now ? cached : null;
}

async function writeEntry(key: string, entry: RateLimitEntry): Promise<void> {
  pruneMemory(Date.now());
  memoryStore.set(key, entry);
  try {
    await db.collection(RATE_LIMIT_COLLECTION).doc(key).set({
      count: entry.count,
      resetAt: entry.resetAt,
      updatedAt: new Date().toISOString(),
    });
  } catch {
    // Keep memory entry active even if persistence fails.
  }
}

export async function checkAdminLoginRateLimit(request: NextRequest): Promise<RateLimitStatus> {
  const now = Date.now();
  const limit = maxAttempts();
  const key = keyForRequest(request);
  const entry = await readEntry(key, now);

  if (!entry || entry.resetAt <= now) {
    return { limited: false, remaining: limit, retryAfter: 0 };
  }

  const remaining = Math.max(0, limit - entry.count);
  const retryAfter = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
  return {
    limited: entry.count >= limit,
    remaining,
    retryAfter,
  };
}

export async function recordAdminLoginFailure(request: NextRequest): Promise<RateLimitStatus> {
  const now = Date.now();
  const limit = maxAttempts();
  const key = keyForRequest(request);
  const current = await readEntry(key, now);

  const next: RateLimitEntry =
    current && current.resetAt > now
      ? { count: current.count + 1, resetAt: current.resetAt }
      : { count: 1, resetAt: now + windowMs() };

  await writeEntry(key, next);

  const remaining = Math.max(0, limit - next.count);
  const retryAfter = Math.max(1, Math.ceil((next.resetAt - now) / 1000));
  return {
    limited: next.count >= limit,
    remaining,
    retryAfter,
  };
}

export async function clearAdminLoginFailures(request: NextRequest): Promise<void> {
  const key = keyForRequest(request);
  memoryStore.delete(key);
  try {
    await db.collection(RATE_LIMIT_COLLECTION).doc(key).delete();
  } catch {
    // Non-fatal if doc does not exist or DB is unavailable.
  }
}

export async function cleanupExpiredRateLimits(): Promise<number> {
  const now = Date.now();
  for (const [key, entry] of memoryStore) {
    if (entry.resetAt <= now) memoryStore.delete(key);
  }

  let deleted = 0;
  try {
    const snapshot = await db.collection(RATE_LIMIT_COLLECTION)
      .where('resetAt', '<=', now)
      .get();
    for (const doc of snapshot.docs) {
      await db.collection(RATE_LIMIT_COLLECTION).doc(doc.id).delete();
      deleted++;
    }
  } catch (error) {
    console.error('Rate limit cleanup error:', error);
  }
  return deleted;
}

export function rateLimitedResponse(retryAfter: number): NextResponse {
  return NextResponse.json(
    {
      error: 'Terlalu banyak percobaan login. Coba lagi nanti.',
      retryAfter,
    },
    {
      status: 429,
      headers: { 'Retry-After': String(retryAfter) },
    }
  );
}

/**
 * Authorize an admin API request via session cookie or Basic auth.
 * Rate-limits repeated invalid Basic auth attempts without penalizing
 * cookie-only session checks.
 */
export async function requireAdminApi(request: NextRequest): Promise<NextResponse | null> {
  if (hasAdminSession(request)) return null;

  const hasAuthHeader = Boolean(request.headers.get('authorization'));
  if (!hasAuthHeader) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const status = await checkAdminLoginRateLimit(request);
  if (status.limited) return rateLimitedResponse(status.retryAfter);

  if (isAdminRequest(request)) {
    await clearAdminLoginFailures(request);
    return null;
  }

  const updated = await recordAdminLoginFailure(request);
  if (updated.limited) return rateLimitedResponse(updated.retryAfter);
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

export interface PublicRateLimitResult extends RateLimitStatus {
  limit: number;
}

function consumePublicRateLimit(
  request: NextRequest,
  scope: string,
  limit: number,
  windowSeconds: number
): PublicRateLimitResult {
  const now = Date.now();
  const windowDurationMs = windowSeconds * 1000;
  const key = keyForRequest(request, scope);

  if (publicMemoryStore.size >= 500) {
    for (const [k, entry] of publicMemoryStore) {
      if (entry.resetAt <= now) publicMemoryStore.delete(k);
    }
  }

  const current = publicMemoryStore.get(key);
  if (!current || current.resetAt <= now) {
    publicMemoryStore.set(key, { count: 1, resetAt: now + windowDurationMs });
    return {
      limited: false,
      limit,
      remaining: Math.max(0, limit - 1),
      retryAfter: 0,
    };
  }

  if (current.count >= limit) {
    return {
      limited: true,
      limit,
      remaining: 0,
      retryAfter: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
    };
  }

  current.count += 1;
  return {
    limited: false,
    limit,
    remaining: Math.max(0, limit - current.count),
    retryAfter: 0,
  };
}

export function checkCreateBinRateLimit(request: NextRequest): PublicRateLimitResult {
  const limit = parsePositiveInt(process.env.BIN_CREATE_RATE_LIMIT, 5);
  const windowSeconds = parsePositiveInt(process.env.BIN_CREATE_WINDOW_SECONDS, 60);
  return consumePublicRateLimit(request, 'bin_create', limit, windowSeconds);
}

export function checkUploadFileRateLimit(request: NextRequest): PublicRateLimitResult {
  const limit = parsePositiveInt(process.env.FILE_UPLOAD_RATE_LIMIT, 30);
  const windowSeconds = parsePositiveInt(process.env.FILE_UPLOAD_WINDOW_SECONDS, 60);
  return consumePublicRateLimit(request, 'file_upload', limit, windowSeconds);
}

export function publicRateLimitedResponse(
  result: PublicRateLimitResult,
  message = 'Terlalu banyak permintaan. Coba lagi sebentar lagi.'
): NextResponse {
  return NextResponse.json(
    {
      error: message,
      retryAfter: result.retryAfter,
    },
    {
      status: 429,
      headers: {
        'Retry-After': String(result.retryAfter),
        'X-RateLimit-Limit': String(result.limit),
        'X-RateLimit-Remaining': String(result.remaining),
      },
    }
  );
}
