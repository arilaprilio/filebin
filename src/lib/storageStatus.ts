import { db, BINS_COLLECTION } from '@/lib/firebase';
import type { Bin } from '@/types';

const DEFAULT_LIMIT_GB = 25;
const DEFAULT_LOW_THRESHOLD_MB = 100;
const STATUS_CACHE_TTL_MS = 30_000;

export interface StorageStatus {
  limitBytes: number;
  usedBytes: number;
  remainingBytes: number;
  thresholdBytes: number;
  uploadsDisabled: boolean;
}

let cachedStatus: { value: StorageStatus; expiresAt: number } | null = null;

function parsePositiveNumber(raw: string | undefined): number | null {
  if (!raw) return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

export function getStorageLimitBytes(): number {
  const mb = parsePositiveNumber(process.env.STORAGE_LIMIT_MB);
  if (mb !== null) return Math.round(mb * 1024 * 1024);

  const gb = parsePositiveNumber(process.env.STORAGE_LIMIT_GB);
  const resolvedGb = gb ?? DEFAULT_LIMIT_GB;
  return Math.round(resolvedGb * 1024 * 1024 * 1024);
}

export function getStorageLowThresholdBytes(): number {
  const mb = parsePositiveNumber(process.env.STORAGE_LOW_THRESHOLD_MB);
  const resolvedMb = mb ?? DEFAULT_LOW_THRESHOLD_MB;
  return Math.round(resolvedMb * 1024 * 1024);
}

export function invalidateStorageStatusCache(): void {
  cachedStatus = null;
}

export async function getStorageStatus(forceRefresh = false): Promise<StorageStatus> {
  const now = Date.now();
  if (!forceRefresh && cachedStatus && cachedStatus.expiresAt > now) {
    return cachedStatus.value;
  }

  const limitBytes = getStorageLimitBytes();
  const thresholdBytes = getStorageLowThresholdBytes();

  const snapshot = await db.collection(BINS_COLLECTION).get();
  const usedBytes = snapshot.docs.reduce((sum, doc) => {
    const data = doc.data() as Partial<Bin>;
    return sum + (typeof data.totalSize === 'number' && data.totalSize > 0 ? data.totalSize : 0);
  }, 0);

  const remainingBytes = Math.max(0, limitBytes - usedBytes);
  const status: StorageStatus = {
    limitBytes,
    usedBytes,
    remainingBytes,
    thresholdBytes,
    uploadsDisabled: remainingBytes <= thresholdBytes,
  };

  cachedStatus = { value: status, expiresAt: now + STATUS_CACHE_TTL_MS };
  return status;
}
