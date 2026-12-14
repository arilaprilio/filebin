'use client';

import { useEffect, useState } from 'react';
import { Database, CheckCircle2, AlertCircle, Clock, Loader2, Pencil, Plus, Trash2, Plug, Eye, EyeOff } from 'lucide-react';
import { useToast } from '@/components/Toast';
import { showConfirm } from '@/lib/swal';
import StorageMigration from './StorageMigration';

interface Profile {
  id: string;
  bucket: string;
  endpoint: string;
  region: string;
  createdAt?: string;
  updatedAt: string;
  activatedAt?: string | null;
  active: boolean;
  hasCredentials: boolean;
}

const ROTATION_DAYS = 30;
const ROTATION_WARN_DAYS = 25;

function elapsedDays(iso: string): number | null {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  return Math.max(0, Math.floor((Date.now() - ts) / (1000 * 60 * 60 * 24)));
}

function formatElapsed(iso: string): string | null {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return null;
  const diffMs = Math.max(0, Date.now() - ts);
  const hours = Math.floor(diffMs / (1000 * 60 * 60));
  const days = Math.floor(hours / 24);
  if (days >= 1) return `${days} hari`;
  if (hours >= 1) return `${hours} jam`;
  const mins = Math.floor(diffMs / (1000 * 60));
  return mins >= 1 ? `${mins} menit` : '';
}

function formatShortDate(iso: string): string {
  const ts = Date.parse(iso);
  if (Number.isNaN(ts)) return '';
  return new Date(ts).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

const EMPTY = {
  endpoint: 'https://gateway.storjshare.io',
  region: 'us-east-1',
  bucket: '',
  accessKey: '',
  secretKey: '',
};

export default function StorageSettings({ apiBase = '/api/admin' }: { apiBase?: string }) {
  const storageUrl = `${apiBase}/storage`;
  const { toast } = useToast();
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [form, setForm] = useState(EMPTY);
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [testing, setTesting] = useState(false);
  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [showSecret, setShowSecret] = useState(false);
  const [expanded, setExpanded] = useState(false);

  async function load() {
    try {
      const res = await fetch(storageUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error('Gagal memuat profil');
      const data = await res.json();
      setProfiles(data.profiles || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal memuat profil');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  function resetForm() {
    setForm(EMPTY);
    setEditId(null);
    setError('');
    setShowSecret(false);
  }

  function edit(profile: Profile) {
    setEditId(profile.id);
    setForm({
      endpoint: profile.endpoint,
      region: profile.region,
      bucket: profile.bucket,
      accessKey: '',
      secretKey: '',
    });
    setError('');
    setExpanded(true);
  }

  async function testConnection() {
    setTesting(true);
    setError('');
    try {
      const res = await fetch(storageUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test', id: editId, config: form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Tes koneksi gagal');
      toast(data.message || 'Koneksi berhasil', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Tes koneksi gagal');
    } finally {
      setTesting(false);
    }
  }

  async function testProfile(profile: Profile) {
    setTestingId(profile.id);
    setError('');
    try {
      const res = await fetch(storageUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test', id: profile.id }),
      });
      const data = await res.json();
      if (!res.ok) {
        const msg = data.error || 'Tes koneksi gagal';
        setTestResults(prev => ({ ...prev, [profile.id]: { ok: false, message: msg } }));
        toast(`${profile.bucket}: ${msg}`, 'error');
        return;
      }
      const msg = data.message || 'Koneksi berhasil';
      setTestResults(prev => ({ ...prev, [profile.id]: { ok: true, message: msg } }));
      toast(`${profile.bucket}: ${msg}`, 'success');
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Tes koneksi gagal';
      setTestResults(prev => ({ ...prev, [profile.id]: { ok: false, message: msg } }));
      toast(`${profile.bucket}: ${msg}`, 'error');
    } finally {
      setTestingId(null);
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const res = await fetch(storageUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save', id: editId, config: form }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menyimpan profil');
      setProfiles(data.profiles || []);
      toast('Profil disimpan dan diaktifkan', 'success');
      resetForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menyimpan profil');
    } finally {
      setSaving(false);
    }
  }

  async function activate(id: string) {
    setError('');
    try {
      const res = await fetch(storageUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'activate', id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengaktifkan profil');
      setProfiles(data.profiles || []);
      toast('Profil aktif diganti', 'success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal mengaktifkan profil');
    }
  }

  async function remove(id: string) {
    const approved = await showConfirm(
      'Hapus profil storage?',
      'File lama yang memakai profil ini tidak akan bisa diakses lagi. Pastikan semua file sudah dimigrasi.',
      'Ya, hapus profil',
      'Batal'
    );
    if (!approved) return;
    setError('');
    try {
      const res = await fetch(storageUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus profil');
      setProfiles(data.profiles || []);
      toast('Profil dihapus', 'success');
      if (editId === id) resetForm();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Gagal menghapus profil');
    }
  }

  return (
    <section className="neo-card-static neo-card-blue mb-8" aria-labelledby="storj-storage-heading">
      <div className="flex items-center justify-between gap-3 flex-wrap mb-3">
        <div>
          <h2 id="storj-storage-heading" className="neo-heading text-lg flex items-center gap-2">
            <Database size={20} aria-hidden="true" /> Storj Storage
          </h2>
          <p className="text-xs font-medium text-[var(--color-ink-soft)] mt-1">
            Ganti bucket atau key tanpa restart. File lama tetap memakai profil saat diupload.
          </p>
        </div>
        <button
          type="button"
          aria-expanded={expanded}
          onClick={() => { resetForm(); setExpanded(!expanded); }}
          className="neo-btn neo-btn-sm neo-btn-yellow"
        >
          <Plus size={14} aria-hidden="true" /> {expanded ? 'Tutup' : 'Profil Baru'}
        </button>
      </div>

      {error && (
        <div role="alert" className="mb-3 border-[2px] border-[var(--color-on-accent)] rounded-lg bg-[var(--color-neo-pink)] px-3 py-2 text-sm font-bold text-[var(--color-on-accent)]">
          {error}
        </div>
      )}

      {expanded && (
        <form onSubmit={save} className="bg-[var(--color-surface)] text-[var(--color-ink)] border-[2.5px] border-[var(--color-on-accent)] rounded-xl p-4 mb-4 space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="text-xs font-bold block">Endpoint
              <input className="neo-input mt-1 !text-sm" value={form.endpoint} onChange={e => setForm({ ...form, endpoint: e.target.value })} required />
            </label>
            <label className="text-xs font-bold block">Region
              <input className="neo-input mt-1 !text-sm" value={form.region} onChange={e => setForm({ ...form, region: e.target.value })} required />
            </label>
            <label className="text-xs font-bold md:col-span-2 block">Bucket
              <input className="neo-input mt-1 !text-sm" value={form.bucket} onChange={e => setForm({ ...form, bucket: e.target.value })} placeholder="filebin-baru" required />
            </label>
            <label className="text-xs font-bold block">
              Access Key {editId && <span className="font-normal text-[var(--color-ink-muted)]">(kosongkan jika tetap)</span>}
              <input className="neo-input mt-1 !text-sm font-mono" type="password" autoComplete="off" value={form.accessKey} onChange={e => setForm({ ...form, accessKey: e.target.value })} required={!editId} />
            </label>
            <label className="text-xs font-bold block">
              Secret Key {editId && <span className="font-normal text-[var(--color-ink-muted)]">(kosongkan jika tetap)</span>}
              <span className="relative block">
                <input className="neo-input mt-1 !text-sm font-mono pr-12" type={showSecret ? 'text' : 'password'} autoComplete="new-password" value={form.secretKey} onChange={e => setForm({ ...form, secretKey: e.target.value })} required={!editId} />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 w-10 h-10 inline-flex items-center justify-center rounded-lg"
                  aria-label={showSecret ? 'Sembunyikan secret' : 'Tampilkan secret'}
                  aria-pressed={showSecret}
                >
                  {showSecret ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </span>
            </label>
          </div>
          <div className="flex gap-2 flex-wrap pt-1">
            <button type="button" onClick={testConnection} disabled={testing || saving} className="neo-btn neo-btn-sm">
              {testing ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <Plug size={14} aria-hidden="true" />} Tes Koneksi
            </button>
            <button type="submit" disabled={saving || testing} className="neo-btn neo-btn-sm neo-btn-green">
              {saving ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <CheckCircle2 size={14} aria-hidden="true" />} Simpan & Aktifkan
            </button>
            {editId && <button type="button" onClick={resetForm} className="neo-btn neo-btn-sm">Batal</button>}
          </div>
          <p className="text-xs text-[var(--color-ink-muted)]">
            Simpan menjalankan tes baca, tulis, dan hapus terlebih dahulu. Kredensial dienkripsi di server dan tidak dikirim kembali ke browser.
          </p>
        </form>
      )}

      <div className="space-y-2">
        {loading ? (
          <div className="flex items-center gap-2 text-sm font-bold py-2" aria-busy="true">
            <Loader2 size={18} aria-hidden="true" className="animate-spin" />
            <span>Memuat profil storage...</span>
          </div>
        ) : profiles.length === 0 ? (
          <p className="text-sm font-medium text-[var(--color-ink-soft)] py-2">
            Belum ada profil storage. Tambahkan profil baru untuk mulai menyimpan file.
          </p>
        ) : profiles.map(profile => {
          const result = testResults[profile.id];
          const isTestingProfile = testingId === profile.id;
          return (
            <div key={profile.id} className="flex flex-col gap-2 bg-[var(--color-surface)] text-[var(--color-ink)] border-[2px] border-[var(--color-on-accent)] rounded-lg px-3 py-2.5">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold font-mono text-sm text-[var(--color-ink)]">{profile.bucket}</span>
                    {profile.active && <span className="neo-badge neo-badge-green !text-xs !py-0.5 !px-2">Aktif</span>}
                    {profile.id === 'legacy' && <span className="text-xs font-medium text-[var(--color-ink-muted)]">dari .env</span>}
                    {(() => {
                      const refIso = profile.createdAt || profile.activatedAt;
                      const days = refIso ? elapsedDays(refIso) : null;
                      if (days === null || days < ROTATION_WARN_DAYS) return null;
                      const overdue = days >= ROTATION_DAYS;
                      const remaining = Math.max(0, ROTATION_DAYS - days);
                      return (
                        <span className={`neo-badge !text-xs !py-0.5 !px-2 ${overdue ? 'neo-badge-pink' : 'neo-badge-yellow'}`}>
                          {overdue ? `Waktunya rotasi (${days} hari)` : `Segera rotasi (sisa ${remaining} hari)`}
                        </span>
                      );
                    })()}
                  </div>
                  <p className="text-xs text-[var(--color-ink-muted)] truncate">{profile.endpoint} · {profile.region} · ID: {profile.id}</p>
                  {(profile.createdAt || profile.activatedAt) && (() => {
                    const createdElapsed = profile.createdAt ? formatElapsed(profile.createdAt) : null;
                    const activeElapsed = profile.active && profile.activatedAt ? formatElapsed(profile.activatedAt) : null;
                    const activeDays = profile.active && profile.activatedAt ? elapsedDays(profile.activatedAt) : null;
                    if (createdElapsed === null && activeElapsed === null) return null;
                    return (
                      <p className="text-xs text-[var(--color-ink-muted)] flex items-center gap-1.5 flex-wrap mt-1">
                        <Clock size={12} aria-hidden="true" className="shrink-0" />
                        {createdElapsed !== null && profile.createdAt && (
                          <span>
                            {createdElapsed ? `Ditambah ${createdElapsed} lalu` : 'Baru ditambahkan'} ({formatShortDate(profile.createdAt)})
                          </span>
                        )}
                        {createdElapsed !== null && activeElapsed !== null && (
                          <span aria-hidden="true">·</span>
                        )}
                        {activeElapsed !== null && profile.activatedAt && (
                          <span className="font-bold text-[var(--color-ink)]">
                            {activeDays !== null
                              ? `Aktif ${activeDays}/${ROTATION_DAYS} hari`
                              : (activeElapsed ? `Aktif ${activeElapsed}` : 'Baru diaktifkan')}
                            {' '}(sejak {formatShortDate(profile.activatedAt)})
                          </span>
                        )}
                      </p>
                    );
                  })()}
                </div>
                <div className="flex gap-2 flex-wrap shrink-0">
                  <button
                    type="button"
                    onClick={() => testProfile(profile)}
                    disabled={isTestingProfile || testingId !== null}
                    className="neo-btn neo-btn-sm"
                  >
                    {isTestingProfile
                      ? <Loader2 size={14} aria-hidden="true" className="animate-spin" />
                      : <Plug size={14} aria-hidden="true" />}
                    <span>{isTestingProfile ? 'Menguji...' : 'Tes Koneksi'}</span>
                  </button>
                  {!profile.active && (
                    <button type="button" onClick={() => activate(profile.id)} className="neo-btn neo-btn-sm neo-btn-green">
                      Pakai
                    </button>
                  )}
                  {profile.id !== 'legacy' && (
                    <button type="button" onClick={() => edit(profile)} className="neo-btn neo-btn-sm" aria-label={`Edit profil ${profile.bucket}`}>
                      <Pencil size={14} aria-hidden="true" />
                    </button>
                  )}
                  {profile.id !== 'legacy' && !profile.active && (
                    <button type="button" onClick={() => remove(profile.id)} className="neo-btn neo-btn-sm neo-btn-pink" aria-label={`Hapus profil ${profile.bucket}`}>
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              {result && (
                <p
                  role={result.ok ? 'status' : 'alert'}
                  className={`text-xs font-bold flex items-center gap-1.5 border-t border-[var(--color-ink)]/20 pt-2 ${
                    result.ok ? 'text-[var(--color-ink)]' : 'text-[var(--color-error-text)]'
                  }`}
                >
                  {result.ok
                    ? <CheckCircle2 size={14} aria-hidden="true" className="shrink-0" />
                    : <AlertCircle size={14} aria-hidden="true" className="shrink-0" />}
                  <span>{result.message}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>

      <StorageMigration apiBase={apiBase} profiles={profiles} onChanged={load} />
    </section>
  );
}
