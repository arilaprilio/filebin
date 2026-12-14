import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { getUploadUrl } from '@/lib/storj';
import { generateFileId, MAX_FILE_SIZE, MAX_FILES_PER_BIN, BIN_EXPIRY_MS, sanitizeFileName, sanitizeContentType } from '@/lib/utils';
import { getActiveStorageId } from '@/lib/storjConfig';
import { isBinExpired, cleanupExpiredBin } from '@/lib/cleanup';
import { canMutateBin, isValidBinId } from '@/lib/auth';
import { hasAdminSession } from '@/lib/session';
import { checkUploadFileRateLimit, publicRateLimitedResponse } from '@/lib/rateLimit';
import { getStorageStatus, invalidateStorageStatusCache } from '@/lib/storageStatus';
import { FieldValue } from '@/lib/firebase';
import type { Bin, BinFile } from '@/types';

type Params = { params: Promise<{ id: string }> };

export async function POST(request: NextRequest, { params }: Params) {
  if (!hasAdminSession(request)) {
    const rate = checkUploadFileRateLimit(request);
    if (rate.limited) {
      return publicRateLimitedResponse(
        rate,
        'Terlalu banyak upload file dalam waktu singkat. Tunggu sebentar lalu coba lagi.'
      );
    }
  }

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

    // Owner or authenticated admin may upload
    if (!canMutateBin(request, bin.ownerKey)) {
      return NextResponse.json({ error: 'Only the bin owner can upload files' }, { status: 403 });
    }

    if (isBinExpired(bin)) {
      await cleanupExpiredBin(bin);
      return NextResponse.json({ error: 'Bin has expired' }, { status: 410 });
    }

    if (bin.readonly) {
      return NextResponse.json({ error: 'Bin is read-only' }, { status: 403 });
    }

    if (bin.fileCount >= MAX_FILES_PER_BIN) {
      return NextResponse.json(
        { error: `Maximum ${MAX_FILES_PER_BIN} files per bin` },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { fileName, fileSize, fileType } = body;

    if (!fileName || typeof fileName !== 'string') {
      return NextResponse.json({ error: 'fileName is required' }, { status: 400 });
    }

    // fileSize must be a positive integer (not a string, not NaN, not negative)
    if (typeof fileSize !== 'number' || !Number.isInteger(fileSize) || fileSize <= 0) {
      return NextResponse.json({ error: 'fileSize must be a positive integer' }, { status: 400 });
    }

    if (fileSize > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 500MB' },
        { status: 400 }
      );
    }

    const storageStatus = await getStorageStatus().catch(() => null);
    if (storageStatus && (storageStatus.uploadsDisabled || storageStatus.remainingBytes - fileSize < storageStatus.thresholdBytes)) {
      return NextResponse.json(
        { error: 'Sisa ruang penyimpanan hampir habis. Upload ditutup sementara.' },
        { status: 507 }
      );
    }

    // Sanitize untrusted input before it reaches an S3 key or a header
    const safeName = sanitizeFileName(fileName);
    const contentType = sanitizeContentType(fileType);

    const fileId = generateFileId();
    const storjKey = `bins/${binId}/${fileId}-${safeName}`;

    const storageId = await getActiveStorageId();
    const uploadUrl = await getUploadUrl(storjKey, contentType, fileSize, storageId);

    const now = new Date();
    const binFile: BinFile = {
      id: fileId,
      name: safeName,
      size: fileSize,
      type: contentType,
      storjKey,
      storageId,
      uploadedAt: now.toISOString(),
      expiresAt: new Date(now.getTime() + BIN_EXPIRY_MS).toISOString(),
      downloads: 0,
    };

    await db.collection(BINS_COLLECTION).doc(binId).update({
      files: FieldValue.arrayUnion(binFile),
      fileCount: FieldValue.increment(1),
      totalSize: FieldValue.increment(fileSize),
      updatedAt: new Date().toISOString(),
      // Extend bin expiry on new upload
      expiresAt: new Date(Date.now() + BIN_EXPIRY_MS).toISOString(),
    });
    invalidateStorageStatusCache();

    return NextResponse.json({ uploadUrl, file: binFile }, { status: 201 });
  } catch (error) {
    console.error('Error creating upload URL:', error);
    return NextResponse.json({ error: 'Failed to create upload URL' }, { status: 500 });
  }
}
