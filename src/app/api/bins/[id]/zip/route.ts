import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { getDownloadUrl } from '@/lib/storj';
import { isBinExpired, cleanupExpiredBin } from '@/lib/cleanup';
import { isValidBinId } from '@/lib/auth';
import type { Bin } from '@/types';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id: binId } = await params;
    if (!isValidBinId(binId)) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }

    const binDoc = await db.collection(BINS_COLLECTION).doc(binId).get();
    if (!binDoc.exists) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }

    const bin = binDoc.data() as Bin;

    if (isBinExpired(bin)) {
      await cleanupExpiredBin(bin);
      return NextResponse.json({ error: 'Bin has expired' }, { status: 410 });
    }

    if (bin.files.length === 0) {
      return NextResponse.json({ error: 'No files in bin' }, { status: 400 });
    }

    // Generate presigned download URLs for all files
    const files = await Promise.all(
      bin.files.map(async (file) => ({
        name: file.name,
        size: file.size,
        url: await getDownloadUrl(file.storjKey, file.name, file.storageId),
      }))
    );

    return NextResponse.json({ binId, files });
  } catch (error) {
    console.error('Error generating ZIP URLs:', error);
    return NextResponse.json({ error: 'Failed to generate download URLs' }, { status: 500 });
  }
}
