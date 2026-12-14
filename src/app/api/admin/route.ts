import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { cleanupExpiredBin } from '@/lib/cleanup';
import { requireAdminApi } from '@/lib/rateLimit';
import { invalidateStorageStatusCache } from '@/lib/storageStatus';
import type { Bin } from '@/types';

export async function GET(request: NextRequest) {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const snapshot = await db.collection(BINS_COLLECTION).get();
    const rawBins = snapshot.docs.map(doc => doc.data() as Bin);
    const now = new Date();

    const stats = {
      totalBins: rawBins.length,
      totalFiles: rawBins.reduce((sum, b) => sum + b.fileCount, 0),
      totalSize: rawBins.reduce((sum, b) => sum + b.totalSize, 0),
      activeBins: rawBins.filter(b => new Date(b.expiresAt) > now).length,
      expiredBins: rawBins.filter(b => new Date(b.expiresAt) <= now).length,
    };

    const bins = rawBins.map(({ ownerKey, ...safeBin }) => {
      void ownerKey;
      return safeBin;
    });

    return NextResponse.json({ stats, bins });
  } catch (error) {
    console.error('Admin error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const denied = await requireAdminApi(request);
    if (denied) return denied;

    const { action } = await request.json();

    if (action === 'cleanup') {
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

      return NextResponse.json({
        success: true,
        cleaned: { bins: deletedBins, files: deletedFiles },
      });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (error) {
    console.error('Admin action error:', error);
    return NextResponse.json({ error: 'Internal error' }, { status: 500 });
  }
}
