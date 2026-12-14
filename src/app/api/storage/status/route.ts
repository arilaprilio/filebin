import { NextResponse } from 'next/server';
import { getStorageStatus, getStorageLimitBytes, getStorageLowThresholdBytes } from '@/lib/storageStatus';

export async function GET() {
  try {
    const status = await getStorageStatus();
    return NextResponse.json(status, {
      headers: { 'Cache-Control': 'no-store' },
    });
  } catch (error) {
    console.error('Failed to read storage status:', error);
    const limitBytes = getStorageLimitBytes();
    const thresholdBytes = getStorageLowThresholdBytes();
    return NextResponse.json(
      {
        limitBytes,
        usedBytes: 0,
        remainingBytes: limitBytes,
        thresholdBytes,
        uploadsDisabled: false,
        unavailable: true,
      },
      { status: 200, headers: { 'Cache-Control': 'no-store' } }
    );
  }
}
