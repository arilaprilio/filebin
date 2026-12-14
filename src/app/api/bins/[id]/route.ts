import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { deleteFromStorj } from '@/lib/storj';
import { isBinExpired, cleanupExpiredBin } from '@/lib/cleanup';
import { canMutateBin, hasValidOwnerKey, isValidBinId } from '@/lib/auth';
import { invalidateStorageStatusCache } from '@/lib/storageStatus';
import type { Bin } from '@/types';

type Params = { params: Promise<{ id: string }> };

export async function GET(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    if (!isValidBinId(id)) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }
    const doc = await db.collection(BINS_COLLECTION).doc(id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }

    const bin = doc.data() as Bin;

    if (isBinExpired(bin)) {
      // Reclaim storage immediately
      await cleanupExpiredBin(bin);
      return NextResponse.json({ error: 'Bin has expired' }, { status: 410 });
    }

    const isOwner = hasValidOwnerKey(request, bin.ownerKey);

    const { ownerKey, ...safeBin } = bin;
    void ownerKey;
    return NextResponse.json({ ...safeBin, isOwner });
  } catch (error) {
    console.error('Error fetching bin:', error);
    return NextResponse.json({ error: 'Failed to fetch bin' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Params) {
  try {
    const { id } = await params;
    if (!isValidBinId(id)) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }
    const doc = await db.collection(BINS_COLLECTION).doc(id).get();

    if (!doc.exists) {
      return NextResponse.json({ error: 'Bin not found' }, { status: 404 });
    }

    const bin = doc.data() as Bin;

    // Owner or authenticated admin may delete
    if (!canMutateBin(request, bin.ownerKey)) {
      return NextResponse.json({ error: 'Only the bin owner can delete this bin' }, { status: 403 });
    }

    for (const file of bin.files) {
      try { await deleteFromStorj(file.storjKey, file.storageId); } catch (e) {
        console.error(`Failed to delete ${file.storjKey}:`, e);
      }
    }

    await db.collection(BINS_COLLECTION).doc(id).delete();
    invalidateStorageStatusCache();
    return NextResponse.json({ success: true, deleted: id });
  } catch (error) {
    console.error('Error deleting bin:', error);
    return NextResponse.json({ error: 'Failed to delete bin' }, { status: 500 });
  }
}
