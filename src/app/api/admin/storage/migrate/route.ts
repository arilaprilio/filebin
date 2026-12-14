import { NextRequest, NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/rateLimit';
import { cancelMigration, confirmMigrationItem, deleteMigrationJob, failMigrationItem, getMigrationJob, listMigrationJobs, nextMigrationItem, startMigration } from '@/lib/migration';
import { listStorageProfiles } from '@/lib/storjConfig';

function errorResponse(error: unknown, fallback = 'Migrasi gagal') {
  const message = error instanceof Error ? error.message : fallback;
  console.error('Migration error:', message);
  const status = /tidak aktif|tidak cocok|tidak ditemukan|berbeda|wajib/.test(message) ? 400 : 500;
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: NextRequest) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  try {
    const id = request.nextUrl.searchParams.get('id') || undefined;
    if (request.nextUrl.searchParams.get('all') === '1') {
      const jobs = await listMigrationJobs();
      return NextResponse.json({ jobs });
    }
    const job = await getMigrationJob(id);
    return NextResponse.json({ job });
  } catch (error) {
    return errorResponse(error, 'Gagal membaca status migrasi');
  }
}

interface Body {
  action?: 'start' | 'next' | 'confirm' | 'fail' | 'cancel' | 'delete';
  jobId?: string;
  sourceId?: string;
  destId?: string;
  binId?: string;
  fileId?: string;
  error?: string;
}

export async function POST(request: NextRequest) {
  const denied = await requireAdminApi(request);
  if (denied) return denied;
  try {
    const body = await request.json() as Body;
    switch (body.action) {
      case 'start': {
        const job = await startMigration(body.sourceId || '', body.destId || '');
        const profiles = await listStorageProfiles();
        return NextResponse.json({ job, profiles });
      }
      case 'next': {
        if (!body.jobId) return NextResponse.json({ error: 'jobId wajib diisi' }, { status: 400 });
        return NextResponse.json(await nextMigrationItem(body.jobId));
      }
      case 'confirm': {
        if (!body.jobId || !body.binId || !body.fileId) return NextResponse.json({ error: 'Data konfirmasi tidak lengkap' }, { status: 400 });
        const job = await confirmMigrationItem(body.jobId, body.binId, body.fileId);
        return NextResponse.json({ job });
      }
      case 'fail': {
        if (!body.jobId) return NextResponse.json({ error: 'jobId wajib diisi' }, { status: 400 });
        const job = await failMigrationItem(body.jobId, body.error || 'Transfer gagal');
        return NextResponse.json({ job });
      }
      case 'cancel': {
        if (!body.jobId) return NextResponse.json({ error: 'jobId wajib diisi' }, { status: 400 });
        const job = await cancelMigration(body.jobId);
        return NextResponse.json({ job });
      }
      case 'delete': {
        if (!body.jobId) return NextResponse.json({ error: 'jobId wajib diisi' }, { status: 400 });
        await deleteMigrationJob(body.jobId);
        return NextResponse.json({ success: true });
      }
      default:
        return NextResponse.json({ error: 'Action tidak dikenal' }, { status: 400 });
    }
  } catch (error) {
    return errorResponse(error);
  }
}
