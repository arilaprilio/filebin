import { db, ADMIN_COLLECTION, BINS_COLLECTION } from '@/lib/firebase';
import { getDownloadUrl, getUploadUrl, testStorageConnection, verifyStorageObject } from '@/lib/storj';
import { activateStorageProfile, getStorageProfile, LEGACY_STORAGE_ID } from '@/lib/storjConfig';
import { isBinExpired } from '@/lib/cleanup';
import type { Bin, BinFile } from '@/types';

export interface MigrationItem { binId: string; fileId: string }
export interface MigrationCurrent extends MigrationItem { name: string }
export interface MigrationFailure extends MigrationItem { name: string; error: string }

export interface MigrationJob {
  id: string;
  sourceId: string;
  destId: string;
  status: 'running' | 'completed' | 'cancelled';
  pending: MigrationItem[];
  current?: MigrationCurrent | null;
  total: number;
  processed: number;
  succeeded: number;
  skipped: number;
  failures: MigrationFailure[];
  createdAt: string;
  updatedAt: string;
}

function docRef(id: string) { return db.collection(ADMIN_COLLECTION).doc(id); }

async function saveJob(job: MigrationJob): Promise<void> {
  job.updatedAt = new Date().toISOString();
  await docRef(job.id).set(job, { merge: true });
}

export async function getMigrationJob(id?: string): Promise<MigrationJob | null> {
  let jobId = id;
  if (!jobId) {
    const latest = await docRef('migration_latest').get();
    const latestData = latest.data() as { jobId?: string } | undefined;
    jobId = latestData?.jobId;
  }
  if (!jobId) return null;
  const doc = await docRef(jobId).get();
  return doc.exists ? doc.data() as MigrationJob : null;
}

export async function listMigrationJobs(): Promise<MigrationJob[]> {
  const docs = await db.collection(ADMIN_COLLECTION).listDocuments();
  const jobs = await Promise.all(docs
    .filter(doc => doc.id.startsWith('migration_') && doc.id !== 'migration_latest')
    .map(doc => doc.get()));
  return jobs.filter(doc => doc.exists).map(doc => doc.data() as MigrationJob);
}

export async function startMigration(sourceId: string, destId: string): Promise<MigrationJob> {
  if (!sourceId || !destId || sourceId === destId) throw new Error('Pilih dua profil yang berbeda');

  // Reuse an active job instead of processing the same files twice.
  const existing = (await listMigrationJobs()).find(job => job.status === 'running' && job.sourceId === sourceId && job.destId === destId);
  if (existing) return existing;

  await Promise.all([getStorageProfile(sourceId), getStorageProfile(destId)]);

  const test = await testStorageConnection(await getStorageProfile(destId));
  if (!test.ok) throw new Error(test.error || 'Koneksi bucket tujuan gagal');

  const snapshot = await db.collection(BINS_COLLECTION).get();
  const pending: MigrationItem[] = [];
  for (const doc of snapshot.docs) {
    const bin = doc.data() as Bin;
    if (isBinExpired(bin)) continue;
    for (const file of bin.files) {
      if ((file.storageId || LEGACY_STORAGE_ID) === sourceId) pending.push({ binId: bin.id, fileId: file.id });
    }
  }

  const now = new Date().toISOString();
  const job: MigrationJob = {
    id: `migration_${Date.now().toString(36)}`,
    sourceId, destId,
    status: pending.length ? 'running' : 'completed',
    pending,
    total: pending.length,
    processed: 0,
    succeeded: 0,
    skipped: 0,
    failures: [],
    createdAt: now,
    updatedAt: now,
  };
  await saveJob(job);
  await docRef('migration_latest').set({ jobId: job.id }, { merge: true });

  // New uploads immediately use the destination while old files migrate one by one.
  await activateStorageProfile(destId);
  return job;
}

function fileSource(file: BinFile): string { return file.storageId || LEGACY_STORAGE_ID; }

async function makeWorkItem(job: MigrationJob, item: MigrationItem) {
  const binDoc = await db.collection(BINS_COLLECTION).doc(item.binId).get();
  if (!binDoc.exists) return null;
  const bin = binDoc.data() as Bin;
  const file = bin.files.find(f => f.id === item.fileId);
  if (!file || fileSource(file) !== job.sourceId) return null;

  return {
    binId: bin.id,
    fileId: file.id,
    name: file.name,
    size: file.size,
    contentType: file.type,
    downloadUrl: await getDownloadUrl(file.storjKey, file.name, job.sourceId),
    uploadUrl: await getUploadUrl(file.storjKey, file.type, file.size, job.destId),
  };
}

/** Return the next file with source/destination presigned URLs, or done when no work remains. */
export async function nextMigrationItem(jobId: string) {
  const job = await getMigrationJob(jobId);
  if (!job) throw new Error('Migrasi tidak ditemukan');
  if (job.status !== 'running') return { done: true, job };

  while (true) {
    const item = job.current || job.pending[0];
    if (!item) {
      job.status = 'completed';
      await saveJob(job);
      return { done: true, job };
    }

    if (!job.current) job.pending.shift();
    job.current = { ...item, name: '' };
    await saveJob(job);

    const work = await makeWorkItem(job, item);
    if (work) {
      job.current.name = work.name;
      await saveJob(job);
      return { done: false, work, job };
    }

    // File/bin was removed or already migrated by another worker.
    job.current = null;
    job.processed++;
    job.skipped++;
    await saveJob(job);
  }
}

export async function confirmMigrationItem(jobId: string, binId: string, fileId: string) {
  const job = await getMigrationJob(jobId);
  if (!job || job.status !== 'running') throw new Error('Migrasi tidak aktif');
  if (job.current?.binId !== binId || job.current.fileId !== fileId) throw new Error('Item migrasi tidak cocok');

  const binDoc = await db.collection(BINS_COLLECTION).doc(binId).get();
  if (!binDoc.exists) throw new Error('Bin tidak ditemukan');
  const bin = binDoc.data() as Bin;
  const file = bin.files.find(f => f.id === fileId);
  if (!file) throw new Error('File tidak ditemukan');

  const valid = await verifyStorageObject(file.storjKey, file.size, job.destId);
  if (!valid) throw new Error('Verifikasi ukuran file di bucket tujuan gagal');

  // Only update metadata after the object has been verified in the new bucket.
  if (fileSource(file) !== job.destId) {
    const files = bin.files.map(f => f.id === fileId ? { ...f, storageId: job.destId } : f);
    await db.collection(BINS_COLLECTION).doc(binId).update({ files, updatedAt: new Date().toISOString() });
  }

  job.processed++;
  job.succeeded++;
  job.current = null;
  if (!job.pending.length) job.status = 'completed';
  await saveJob(job);
  return job;
}

export async function failMigrationItem(jobId: string, error: string) {
  const job = await getMigrationJob(jobId);
  if (!job || job.status !== 'running') throw new Error('Migrasi tidak aktif');
  if (job.current) {
    job.failures.push({ ...job.current, error: error.slice(0, 200) });
    job.failures = job.failures.slice(-20);
  }
  job.processed++;
  job.current = null;
  if (!job.pending.length) job.status = 'completed';
  await saveJob(job);
  return job;
}

export async function cancelMigration(jobId: string): Promise<MigrationJob> {
  const job = await getMigrationJob(jobId);
  if (!job) throw new Error('Migrasi tidak ditemukan');
  job.status = 'cancelled';
  job.current = null;
  await saveJob(job);
  return job;
}

/** Remove a finished migration record, not any stored files. */
export async function deleteMigrationJob(jobId: string): Promise<void> {
  const job = await getMigrationJob(jobId);
  if (!job) return;
  if (job.status === 'running') throw new Error('Migrasi yang sedang berjalan tidak dapat dihapus');
  await docRef(jobId).delete();
  const latest = await docRef('migration_latest').get();
  if (latest.data()?.jobId === jobId) await docRef('migration_latest').delete();
}
