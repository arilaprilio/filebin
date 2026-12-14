import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { getDownloadUrl, deleteFromStorj } from '@/lib/storj';
import { isBinExpired, cleanupExpiredBin } from '@/lib/cleanup';
import { canMutateBin, isValidBinId } from '@/lib/auth';
import { invalidateStorageStatusCache } from '@/lib/storageStatus';
import type { Bin } from '@/types';

type Params = { params: Promise<{ id: string; fileId: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id: binId, fileId } = await params;
    if (!isValidBinId(binId)) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }
    const binDoc = await db.collection(BINS_COLLECTION).doc(binId).get();
    if (!binDoc.exists) return NextResponse.json({ error: 'Bin not found' }, { status: 404 });

    const bin = binDoc.data() as Bin;
    if (isBinExpired(bin)) {
      await cleanupExpiredBin(bin);
      return NextResponse.json({ error: 'Bin has expired' }, { status: 410 });
    }

    const file = bin.files.find(f => f.id === fileId);
    if (!file) return NextResponse.json({ error: 'File not found' }, { status: 404 });

    const url = await getDownloadUrl(file.storjKey, file.name, file.storageId);
    return NextResponse.redirect(url);
  } catch (error) {
    console.error('Error downloading file:', error);
    return NextResponse.json({ error: 'Failed to download file' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id: binId, fileId } = await params;
    if (!isValidBinId(binId)) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }
    const binDoc = await db.collection(BINS_COLLECTION).doc(binId).get();
    if (!binDoc.exists) return NextResponse.json({ error: 'Bin not found' }, { status: 404 });

    const bin = binDoc.data() as Bin;

    // Owner or authenticated admin may delete
    if (!canMutateBin(request, bin.ownerKey)) {
      return NextResponse.json({ error: 'Only the bin owner can delete files' }, { status: 403 });
    }

    const file = bin.files.find(f => f.id === fileId);
    if (!file) return NextResponse.json({ error: 'File not found' }, { status: 404 });

    await deleteFromStorj(file.storjKey, file.storageId);

    const updatedFiles = bin.files.filter(f => f.id !== fileId);
    await db.collection(BINS_COLLECTION).doc(binId).update({
      files: updatedFiles,
      fileCount: updatedFiles.length,
      totalSize: updatedFiles.reduce((sum, f) => sum + f.size, 0),
      updatedAt: new Date().toISOString(),
    });
    invalidateStorageStatusCache();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json({ error: 'Failed to delete file' }, { status: 500 });
  }
}
