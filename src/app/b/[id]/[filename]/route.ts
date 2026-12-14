import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { getDownloadUrl } from '@/lib/storj';
import { isBinExpired, cleanupExpiredBin } from '@/lib/cleanup';
import { isValidBinId } from '@/lib/auth';
import type { Bin } from '@/types';

type Params = { params: Promise<{ id: string; filename: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id: binId, filename } = await params;
    if (!isValidBinId(binId)) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }

    let decodedFilename: string;
    try {
      decodedFilename = decodeURIComponent(filename);
    } catch {
      return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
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

    // Find file by name
    const file = bin.files.find(f => f.name === decodedFilename);
    if (!file) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }

    // Generate presigned download URL
    const url = await getDownloadUrl(file.storjKey, file.name, file.storageId);

    return NextResponse.redirect(url);
  } catch (error) {
    console.error('Error downloading file:', error);
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 });
  }
}
