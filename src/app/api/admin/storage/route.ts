import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/rateLimit';
import { testStorageConnection } from '@/lib/storj';
import {
  activateStorageProfile,
  deleteStorageProfile,
  getStorageProfile,
  listStorageProfiles,
  saveStorageProfile,
  validateStorageInput,
  LEGACY_STORAGE_ID,
  type StorjCredentials,
} from '@/lib/storjConfig';

function publicProfile(p: StorjCredentials, active: boolean) {
  return {
    id: p.id,
    bucket: p.bucket,
    endpoint: p.endpoint,
    region: p.region,
    updatedAt: p.updatedAt,
    active,
    hasCredentials: Boolean(p.accessKey && p.secretKey),
  };
}

export async function GET(request: NextRequest) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  try {
    const profiles = await listStorageProfiles();
    return NextResponse.json({ profiles }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Storage settings read failed:', error);
    return NextResponse.json({ error: 'Gagal membaca pengaturan storage' }, { status: 500 });
  }
}

interface StorageBody {
  action?: 'test' | 'save' | 'activate' | 'delete';
  id?: string;
  config?: Partial<StorjCredentials>;
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;

  try {
    const body = await request.json() as StorageBody;
    const id = typeof body.id === 'string' ? body.id : undefined;

    if (body.action === 'activate' || body.action === 'delete') {
      if (!id) return NextResponse.json({ error: 'ID profil wajib diisi' }, { status: 400 });
      if (body.action === 'activate') await activateStorageProfile(id);
      else await deleteStorageProfile(id);
      const profiles = await listStorageProfiles();
      return NextResponse.json({ success: true, profiles });
    }

    if (body.action !== 'test' && body.action !== 'save') {
      return NextResponse.json({ error: 'Action tidak dikenal' }, { status: 400 });
    }

    const input = body.config || {};
    const canReadSaved = Boolean(id) && (body.action === 'test' || id !== LEGACY_STORAGE_ID);
    const previous = canReadSaved && id ? await getStorageProfile(id).catch(() => null) : null;
    if (body.action === 'test' && id && !body.config && !previous) {
      return NextResponse.json({ error: 'Profil storage tidak ditemukan' }, { status: 404 });
    }
    const candidate: StorjCredentials = {
      id: id || `candidate-${Date.now()}`,
      endpoint: input.endpoint || previous?.endpoint || '',
      region: input.region || previous?.region || 'us-east-1',
      bucket: input.bucket || previous?.bucket || '',
      // Blank secrets on edit keep the existing encrypted values.
      accessKey: input.accessKey?.trim() || previous?.accessKey || '',
      secretKey: input.secretKey?.trim() || previous?.secretKey || '',
      updatedAt: new Date().toISOString(),
    };

    const validationError = validateStorageInput(candidate);
    if (validationError) return NextResponse.json({ error: validationError }, { status: 400 });

    const test = await testStorageConnection(candidate);
    if (!test.ok) return NextResponse.json({ error: test.error }, { status: 400 });

    if (body.action === 'test') {
      return NextResponse.json({ success: true, message: 'Koneksi dan izin baca/tulis/hapus berhasil.' });
    }

    const saved = await saveStorageProfile(input, id);
    const profiles = await listStorageProfiles();
    return NextResponse.json({ success: true, profile: publicProfile(saved, true), profiles });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Gagal menyimpan pengaturan';
    console.error('Storage settings action failed:', message);
    const status = /tidak dapat|tidak ditemukan|Nonaktifkan/.test(message) ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
