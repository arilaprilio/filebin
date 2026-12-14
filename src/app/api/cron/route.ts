import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { cleanupExpiredBin } from '@/lib/cleanup';
import { safeEqual } from '@/lib/auth';
import { cleanupExpiredRateLimits } from '@/lib/rateLimit';
import { invalidateStorageStatusCache } from '@/lib/storageStatus';
import type { Bin } from '@/types';

export async function GET(request: NextRequest) {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) {
    return NextResponse.json({ error: 'CRON_SECRET belum dikonfigurasi' }, { status: 503 });
  }

  const authHeader = request.headers.get('authorization');
  const bearer = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
  const secret = bearer || request.nextUrl.searchParams.get('secret') || '';

  if (!secret || !safeEqual(secret, expected)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const now = new Date().toISOString();
    const snapshot = await db.collection(BINS_COLLECTION)
      .where('expiresAt', '<=', now)
      .get();

    let deletedBins = 0;
    let deletedFiles = 0;

    for (const doc of snapshot.docs) {
      const bin = doc.data() as Bin;
      const { files } = await cleanupExpiredBin(bin);
      deletedFiles += files;
      deletedBins++;
    }

    if (deletedBins > 0) invalidateStorageStatusCache();
    const deletedRateLimits = await cleanupExpiredRateLimits();

    return NextResponse.json({
      success: true,
      cleaned: {
        bins: deletedBins,
        files: deletedFiles,
        rateLimits: deletedRateLimits,
      },
      timestamp: now,
    });
  } catch (error) {
    console.error('Cron error:', error);
    return NextResponse.json({ error: 'Cleanup failed' }, { status: 500 });
  }
}
