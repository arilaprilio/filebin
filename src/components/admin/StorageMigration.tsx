'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRightLeft, CheckCircle2, Loader2, Play, Square, TriangleAlert } from 'lucide-react';
import { useToast } from '@/components/Toast';

interface Profile { id: string; bucket: string; active: boolean }
interface Job {
  id: string;
  sourceId: string;
  destId: string;
  status: 'running' | 'completed' | 'cancelled';
  total: number;
  processed: number;
  succeeded: number;
  skipped: number;
  failures: { binId: string; fileId: string; name: string; error: string }[];
}
interface Work {
  binId: string;
  fileId: string;
  name: string;
  size: number;
  contentType: string;
  downloadUrl: string;
  uploadUrl: string;
}

export default function StorageMigration({
  apiBase = '/api/admin',
  profiles,
  onChanged,
}: {
  apiBase?: string;
  profiles: Profile[];
  onChanged: () => Promise<void> | void;
}) {
  const migrateUrl = `${apiBase}/storage/migrate`;
  const { toast } = useToast();
  const [sourceId, setSourceId] = useState('legacy');
  const [destId, setDestId] = useState('');
  const [job, setJob] = useState<Job | null>(null);
  const [currentName, setCurrentName] = useState('');
  const [error, setError] = useState('');
  const [starting, setStarting] = useState(false);
  const runningRef = useRef(false);
  const cancelRef = useRef(false);

  async function post(body: Record<string, unknown>) {
    const res = await fetch(migrateUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Migrasi gagal');
    return data;
  }

  const run = async (jobId: string) => {
    if (runningRef.current) return;
    runningRef.current = true;
    cancelRef.current = false;
    setError('');

    try {
      while (!cancelRef.current) {
        const next = await post({ action: 'next', jobId });
        setJob(next.job);
        if (next.done) {
          toast('Migrasi selesai', 'success');
          await onChanged();
          break;
        }

        const work = next.work as Work;
        setCurrentName(work.name);
        try {
          const download = await fetch(work.downloadUrl);
          if (!download.ok) throw new Error(`Download dari bucket lama gagal (${download.status})`);
          const blob = await download.blob();
          if (blob.size !== work.size) throw new Error('Ukuran download tidak sesuai metadata');

          const upload = await fetch(work.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': work.contentType },
            body: blob,
          });
          if (!upload.ok) throw new Error(`Upload ke bucket baru gagal (${upload.status})`);

          const confirmed = await post({ action: 'confirm', jobId, binId: work.binId, fileId: work.fileId });
          setJob(confirmed.job);
        } catch (itemError) {
          // Record the failed item but continue migrating the remaining files.
          const failed = await post({ action: 'fail', jobId, error: itemError instanceof Error ? itemError.message : 'Transfer gagal' }).catch(() => null);
          if (failed?.job) setJob(failed.job);
        }
        setCurrentName('');
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Migrasi terhenti. Klik Lanjutkan untuk melanjutkan.');
    } finally {
      runningRef.current = false;
      setCurrentName('');
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(migrateUrl);
        const data = await res.json();
        if (data.job) {
          setJob(data.job);
          if (data.job.status === 'running') run(data.job.id);
        }
      } catch { /* No previous migration. */ }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!destId && profiles.length > 1) {
      const other = profiles.find(p => p.id !== sourceId && p.id !== 'legacy') || profiles.find(p => p.id !== sourceId);
      if (other) setDestId(other.id);
    }
  }, [profiles, sourceId, destId]);

  async function start() {
    if (!sourceId || !destId || sourceId === destId) {
      setError('Pilih profil sumber dan tujuan yang berbeda.');
      return;
    }
    setStarting(true);
    setError('');
    try {
      const data = await post({ action: 'start', sourceId, destId });
      setJob(data.job);
      await onChanged();
      if (data.job.status === 'running') await run(data.job.id);
      else toast('Semua file sudah berada di bucket tujuan', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memulai migrasi');
    } finally {
      setStarting(false);
    }
  }

  async function cancel() {
    if (!job) return;
    cancelRef.current = true;
    try {
      const data = await post({ action: 'cancel', jobId: job.id });
      setJob(data.job);
      toast('Migrasi dibatalkan. Jalankan lagi kapan saja untuk melanjutkan.', 'info');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal membatalkan');
    }
  }

  const running = runningRef.current;
  const percent = job?.total ? Math.round((job.processed / job.total) * 100) : job?.status === 'completed' ? 100 : 0;

  return (
    <div className="mt-4 bg-[var(--color-surface)] text-[var(--color-ink)] border-[2.5px] border-[var(--color-on-accent)] rounded-xl p-4">
      <h3 className="neo-heading text-base flex items-center gap-2 mb-2">
        <ArrowRightLeft size={18} aria-hidden="true" /> Migrasi Bucket
      </h3>
      <p className="text-xs text-[var(--color-ink-muted)] mb-3">
        Salin semua file dari profil lama ke profil baru dan perbarui metadata. File sumber tidak dihapus otomatis. Migrasi dan aktivasi langsung memakai bucket baru untuk upload berikutnya.
      </p>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <label className="text-xs font-bold block">Dari profil
          <select className="neo-input mt-1 !text-sm" value={sourceId} onChange={e => { setSourceId(e.target.value); setDestId(''); }} disabled={running}>
            {profiles.map(p => <option key={p.id} value={p.id}>{p.bucket} ({p.id})</option>)}
          </select>
        </label>
        <label className="text-xs font-bold block">Ke profil
          <select className="neo-input mt-1 !text-sm" value={destId} onChange={e => setDestId(e.target.value)} disabled={running}>
            <option value="">Pilih tujuan...</option>
            {profiles.filter(p => p.id !== sourceId).map(p => <option key={p.id} value={p.id}>{p.bucket} ({p.id})</option>)}
          </select>
        </label>
      </div>

      {error && (
        <div role="alert" className="mb-3 border-[2px] border-[var(--color-on-accent)] rounded-lg bg-[var(--color-neo-pink)] px-3 py-2 text-xs font-bold text-[var(--color-on-accent)]">
          {error}
        </div>
      )}

      {job && (
        <div className="mb-3">
          <div className="flex justify-between text-xs font-bold mb-1">
            <span>{job.processed}/{job.total} file diproses</span>
            <span>{percent}%</span>
          </div>
          <div
            role="progressbar"
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progres migrasi bucket"
            className="neo-progress !h-4"
          >
            <div className="neo-progress-bar" style={{ width: `${percent}%` }} />
          </div>
          <div className="text-xs text-[var(--color-ink-muted)] mt-1 flex flex-wrap gap-x-3">
            <span>Berhasil: {job.succeeded}</span>
            <span>Dilewati: {job.skipped}</span>
            <span>Gagal: {job.failures.length}</span>
            <span className="uppercase font-bold text-[var(--color-ink)]">{job.status}</span>
          </div>
          {currentName && (
            <p className="text-xs font-bold mt-2 flex items-center gap-1">
              <Loader2 size={12} aria-hidden="true" className="animate-spin" /> {currentName}
            </p>
          )}
          {job.failures.length > 0 && (
            <div className="mt-2 text-xs bg-[var(--color-neo-pink)] border-[2px] border-[var(--color-on-accent)] rounded-lg p-2.5 text-[var(--color-on-accent)]">
              <p className="font-bold flex items-center gap-1">
                <TriangleAlert size={13} aria-hidden="true" /> File yang gagal dapat dicoba lagi dengan migrasi baru:
              </p>
              {job.failures.slice(-3).map(f => <p key={`${f.binId}-${f.fileId}`} className="truncate mt-1">{f.name}: {f.error}</p>)}
            </div>
          )}
        </div>
      )}

      <div className="flex gap-2 flex-wrap items-center">
        <button type="button" onClick={start} disabled={starting || running || profiles.length < 2} className="neo-btn neo-btn-sm neo-btn-green">
          {starting ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <Play size={14} aria-hidden="true" />}
          {job?.status === 'running' ? 'Migrasi Baru' : 'Mulai Migrasi & Aktifkan'}
        </button>
        {job?.status === 'running' && !running && (
          <button type="button" onClick={() => run(job.id)} className="neo-btn neo-btn-sm neo-btn-yellow">
            <Play size={14} aria-hidden="true" /> Lanjutkan
          </button>
        )}
        {running && (
          <button type="button" onClick={cancel} className="neo-btn neo-btn-sm neo-btn-pink">
            <Square size={14} aria-hidden="true" /> Berhenti
          </button>
        )}
        {job?.status === 'completed' && (
          <span className="text-xs font-bold flex items-center gap-1 text-[var(--color-ink)]">
            <CheckCircle2 size={14} aria-hidden="true" /> Selesai
          </span>
        )}
      </div>
      <p className="text-xs text-[var(--color-ink-muted)] mt-2">
        Browser admin mentransfer file langsung antar-bucket tanpa membebani memori server. CORS bucket harus mengizinkan GET dan PUT.
      </p>
    </div>
  );
}
