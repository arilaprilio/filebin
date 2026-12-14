import { NextRequest, NextResponse } from 'next/server';
import { db, BINS_COLLECTION } from '@/lib/firebase';
import { generateBinId, generateFileId, BIN_EXPIRY_MS } from '@/lib/utils';
import { hasAdminSession } from '@/lib/session';
import { checkCreateBinRateLimit, publicRateLimitedResponse } from '@/lib/rateLimit';
import { getStorageStatus } from '@/lib/storageStatus';
import type { Bin } from '@/types';

const BIN_NAME_REGEX = /^[a-zA-Z0-9]+$/;
const BIN_NAME_MIN = 5;
const BIN_NAME_MAX = 40;
const KEY_MIN = 6;
const KEY_MAX = 64;
const MAX_LIST_LIMIT = 200;

export async function POST(request: NextRequest) {
  if (!hasAdminSession(request)) {
    const rate = checkCreateBinRateLimit(request);
    if (rate.limited) {
      return publicRateLimitedResponse(
        rate,
        'Terlalu banyak pembuatan bin. Tunggu sebentar lalu coba lagi.'
      );
    }
  }

  try {
    const storageStatus = await getStorageStatus().catch(() => null);
    if (storageStatus?.uploadsDisabled) {
      return NextResponse.json(
        { error: 'Sisa ruang penyimpanan hampir habis. Upload ditutup sementara.' },
        { status: 507 }
      );
    }

    let body: Record<string, unknown> = {};
    const rawBody = await request.text();
    if (rawBody.trim().length > 0) {
      try {
        const parsed = JSON.parse(rawBody);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
        }
        body = parsed as Record<string, unknown>;
      } catch {
        return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
      }
    }

    let ownerKey: string;
    if (body.key !== undefined && body.key !== null && body.key !== '') {
      if (typeof body.key !== 'string') {
        return NextResponse.json({ error: 'Key must be a string' }, { status: 400 });
      }
      const key = body.key.trim();
      if (key.length < KEY_MIN) {
        return NextResponse.json({ error: 'Key must be at least 6 characters' }, { status: 400 });
      }
      if (key.length > KEY_MAX) {
        return NextResponse.json({ error: 'Key is too long' }, { status: 400 });
      }
      if (!BIN_NAME_REGEX.test(key)) {
        return NextResponse.json({ error: 'Key can only contain letters and numbers' }, { status: 400 });
      }
      ownerKey = key;
    } else {
      ownerKey = generateFileId() + generateFileId();
    }

    let id: string;
    if (body.name !== undefined && body.name !== null && body.name !== '') {
      if (typeof body.name !== 'string') {
        return NextResponse.json({ error: 'Bin name must be a string' }, { status: 400 });
      }
      const name = body.name.trim().toLowerCase();

      if (name.length < BIN_NAME_MIN) {
        return NextResponse.json({ error: 'Bin name must be at least 5 characters' }, { status: 400 });
      }
      if (name.length > BIN_NAME_MAX) {
        return NextResponse.json({ error: 'Bin name is too long' }, { status: 400 });
      }
      if (!BIN_NAME_REGEX.test(name)) {
        return NextResponse.json({ error: 'Bin name can only contain letters and numbers' }, { status: 400 });
      }

      const existing = await db.collection(BINS_COLLECTION).doc(name).get();
      if (existing.exists) {
        return NextResponse.json({ error: 'Bin name already taken' }, { status: 409 });
      }

      id = name;
    } else {
      id = generateBinId();
    }

    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + BIN_EXPIRY_MS).toISOString();

    const bin = {
      id,
      files: [],
      createdAt: now,
      updatedAt: now,
      expiresAt,
      totalSize: 0,
      fileCount: 0,
      approved: true,
      readonly: false,
      ownerKey,
    };

    await db.collection(BINS_COLLECTION).doc(id).set(bin);

    return NextResponse.json({ ...bin, ownerKey }, { status: 201 });
  } catch (error) {
    console.error('Error creating bin:', error);
    return NextResponse.json({ error: 'Failed to create bin' }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  if (!hasAdminSession(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const parsedLimit = Number.parseInt(searchParams.get('limit') || '50', 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0
      ? Math.min(parsedLimit, MAX_LIST_LIMIT)
      : 50;
    const status = searchParams.get('status') || 'all';

    let query = db.collection(BINS_COLLECTION)
      .orderBy('createdAt', 'desc')
      .limit(limit);

    if (status === 'active') {
      query = query.where('expiresAt', '>', new Date().toISOString());
    }

    const snapshot = await query.get();
    const bins = snapshot.docs.map(doc => {
      const { ownerKey, ...safeBin } = doc.data() as Bin;
      void ownerKey;
      return safeBin;
    });

    return NextResponse.json({ bins, total: bins.length });
  } catch (error) {
    console.error('Error listing bins:', error);
    return NextResponse.json({ error: 'Failed to list bins' }, { status: 500 });
  }
}
