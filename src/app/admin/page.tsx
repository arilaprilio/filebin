'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Shield, Trash2, RefreshCw, LogIn, Loader2, Clock, HardDrive,
  FileStack, Archive, AlertTriangle, CheckCircle2, Eye, LogOut
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import type { Bin, AdminStats } from '@/types';
import StorageSettings from '@/components/admin/StorageSettings';
import { showConfirm, showError } from '@/lib/swal';
import { useToast } from '@/components/Toast';
import { formatBytes, formatDate, timeUntilExpiry } from '@/lib/utils';
import { getAdminApiBase } from '@/lib/adminPath';

export default function AdminPage() {
  const { toast } = useToast();
  const pathname = usePathname();
  const apiBase = getAdminApiBase(pathname);
  const [authed, setAuthed] = useState(false);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [bins, setBins] = useState<Bin[]>([]);
  const [cleaning, setCleaning] = useState(false);
  const [authError, setAuthError] = useState('');

  const loadDashboard = useCallback(async (): Promise<boolean> => {
    try {
      const res = await fetch(apiBase);
      if (!res.ok) return false;
      const data = await res.json();
      setStats(data.stats || null);
      setBins(data.bins || []);
      return true;
    } catch {
      return false;
    }
  }, [apiBase]);

  useEffect(() => {
    (async () => {
      const ok = await loadDashboard();
      if (ok) setAuthed(true);
      setChecking(false);
    })();
  }, [loadDashboard]);

  async function login(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setAuthError('');

    try {
      const res = await fetch(`${apiBase}/session`, {
        method: 'POST',
        headers: { Authorization: 'Basic ' + btoa(`admin:${password}`) },
      });

      if (res.status === 429) {
        const data = await res.json().catch(() => ({}));
        const secs = Number(data.retryAfter) || 60;
        const waitText = secs >= 60 ? `${Math.ceil(secs / 60)} menit` : `${secs} detik`;
        setAuthError(`Terlalu banyak percobaan login. Coba lagi dalam ${waitText}.`);
        return;
      }
      if (res.status === 503) {
        setAuthError('ADMIN_PASSWORD belum dikonfigurasi di server.');
        return;
      }
      if (res.status === 401) {
        const data = await res.json().catch(() => ({}));
        const rem = typeof data.remainingAttempts === 'number'
          ? ` (${data.remainingAttempts} percobaan tersisa)`
          : '';
        setAuthError(`Password salah.${rem}`);
        return;
      }
      if (!res.ok) throw new Error();

      setPassword('');
      const ok = await loadDashboard();
      if (ok) setAuthed(true);
      else setAuthError('Koneksi gagal.');
    } catch {
      setAuthError('Koneksi gagal.');
    } finally {
      setLoading(false);
    }
  }

  async function logout() {
    try { await fetch(`${apiBase}/session`, { method: 'DELETE' }); } catch { /* ignore */ }
    setAuthed(false);
    setStats(null);
    setBins([]);
  }

  async function refresh() {
    setLoading(true);
    const ok = await loadDashboard();
    if (!ok) setAuthed(false);
    setLoading(false);
  }

  async function cleanupExpired() {
    const approved = await showConfirm(
      'Hapus bin kedaluwarsa?',
      'Semua bin kedaluwarsa dan filenya akan dihapus permanen dari storage.',
      'Ya, hapus',
      'Batal'
    );
    if (!approved) return;
    setCleaning(true);
    try {
      const res = await fetch(apiBase, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cleanup' }),
      });
      if (res.status === 401) { setAuthed(false); return; }
      const data = await res.json();
      toast(`${data.cleaned.bins} bin dan ${data.cleaned.files} file dibersihkan`, 'success');
      await refresh();
    } catch {
      showError('Gagal membersihkan bin', 'Terjadi kesalahan saat membersihkan data kedaluwarsa. Coba lagi.');
    } finally {
      setCleaning(false);
    }
  }

  async function deleteBin(binId: string) {
    const approved = await showConfirm(
      'Hapus bin ini?',
      `Bin "${binId}" dan semua filenya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`,
      'Ya, hapus',
      'Batal'
    );
    if (!approved) return;
    try {
      const res = await fetch(`/api/bins/${binId}`, { method: 'DELETE' });
      if (res.status === 401 || res.status === 403) { setAuthed(false); return; }
      await refresh();
    } catch {
      showError('Gagal menghapus bin', 'Bin tidak dapat dihapus. Periksa koneksi atau coba lagi.');
    }
  }

  if (checking) {
    return (
      <>
        <Navbar />
        <main id="main-content" className="neo-container py-24 text-center" aria-busy="true">
          <Loader2 size={40} aria-hidden="true" className="animate-spin inline-block" />
          <p className="mt-4 neo-heading text-xl">Memeriksa sesi admin...</p>
        </main>
        <Footer />
      </>
    );
  }

  if (!authed) {
    return (
      <>
        <Navbar />
        <main id="main-content" className="neo-container py-16 flex justify-center">
          <div className="neo-card-static w-full max-w-md">
            <div className="text-center mb-6">
              <div className="w-14 h-14 bg-[var(--color-neo-yellow)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-2xl flex items-center justify-center shadow-[4px_4px_0_var(--color-ink)] mx-auto mb-4">
                <Shield size={28} aria-hidden="true" />
              </div>
              <h1 className="neo-heading text-2xl">Panel Admin</h1>
              <p className="text-sm text-[var(--color-ink-muted)] mt-1">
                Masuk dengan password admin untuk mengelola bin dan profil storage.
              </p>
            </div>

            <form onSubmit={login} className="space-y-4">
              <div>
                <label htmlFor="admin-password" className="block text-sm font-bold mb-1.5 text-[var(--color-ink)]">
                  Password Admin
                </label>
                <input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password admin"
                  aria-invalid={Boolean(authError)}
                  className="neo-input"
                  autoFocus
                />
              </div>
              {authError && (
                <p role="alert" className="text-[var(--color-error-text)] text-sm font-bold flex items-center gap-2">
                  <AlertTriangle size={15} aria-hidden="true" /> {authError}
                </p>
              )}
              <button
                type="submit"
                disabled={loading || !password}
                className="neo-btn neo-btn-yellow w-full"
              >
                {loading ? <Loader2 size={18} aria-hidden="true" className="animate-spin" /> : <LogIn size={18} aria-hidden="true" />}
                Masuk
              </button>
            </form>
          </div>
        </main>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-10 pb-20 min-h-[60vh]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="neo-heading text-3xl flex items-center gap-2.5">
              <Shield size={26} aria-hidden="true" /> Panel Admin
            </h1>
            <p className="text-sm text-[var(--color-ink-muted)] mt-1.5">
              Kelola bin aktif, bersihkan bin kedaluwarsa, dan atur bucket Storj.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              onClick={refresh}
              disabled={loading}
              className="neo-btn neo-btn-sm"
            >
              <RefreshCw size={14} aria-hidden="true" className={loading ? 'animate-spin' : ''} /> Muat Ulang
            </button>
            <button
              type="button"
              onClick={cleanupExpired}
              disabled={cleaning}
              className="neo-btn neo-btn-sm neo-btn-yellow"
            >
              {cleaning ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <Trash2 size={14} aria-hidden="true" />}
              Bersihkan Kedaluwarsa
            </button>
            <button
              type="button"
              onClick={logout}
              className="neo-btn neo-btn-sm neo-btn-pink"
            >
              <LogOut size={14} aria-hidden="true" /> Keluar
            </button>
          </div>
        </div>

        {stats && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
            {[
              { value: stats.totalBins, label: 'Total Bin', bg: 'var(--color-neo-yellow)', accent: true, icon: Archive },
              { value: stats.activeBins, label: 'Bin Aktif', bg: 'var(--color-neo-green)', accent: true, icon: CheckCircle2 },
              { value: stats.expiredBins, label: 'Kedaluwarsa', bg: 'var(--color-neo-pink)', accent: true, icon: Clock },
              { value: stats.totalFiles, label: 'Total File', bg: 'var(--color-neo-blue)', accent: true, icon: FileStack },
              { value: formatBytes(stats.totalSize), label: 'Total Storage', bg: 'var(--color-surface)', accent: false, icon: HardDrive },
            ].map((s) => {
              const Icon = s.icon;
              return (
                <div key={s.label} className="neo-stat" style={{ background: s.bg }}>
                  <div className={`flex items-center gap-2 mb-1.5 ${s.accent ? 'text-[var(--color-on-accent)]' : 'text-[var(--color-ink)]'}`}>
                    <Icon size={17} aria-hidden="true" />
                  </div>
                  <span className={`neo-stat-value text-2xl ${s.accent ? 'text-[var(--color-on-accent)]' : 'text-[var(--color-ink)]'}`}>{s.value}</span>
                  <span className={`neo-stat-label ${s.accent ? 'text-[var(--color-on-accent-soft)]' : 'text-[var(--color-ink-muted)]'}`}>{s.label}</span>
                </div>
              );
            })}
          </div>
        )}

        <StorageSettings apiBase={apiBase} />

        <section className="neo-card-static !p-0 overflow-hidden" aria-labelledby="admin-bins-heading">
          <div className="p-4 border-b-[2.5px] border-[var(--color-ink)] bg-[var(--color-cream)]">
            <h2 id="admin-bins-heading" className="neo-heading text-lg">Semua Bin ({bins.length})</h2>
          </div>

          {bins.length === 0 ? (
            <div className="p-10 text-center">
              <p className="font-bold text-base text-[var(--color-ink)] mb-1">Belum ada bin tersimpan</p>
              <p className="text-sm text-[var(--color-ink-muted)]">
                Bin baru akan muncul di sini setelah pengguna mengunggah file dari halaman beranda.
              </p>
            </div>
          ) : (
            <div className="divide-y-[2px] divide-[var(--color-ink)]">
              {bins.map((bin) => {
                const expired = new Date(bin.expiresAt) < new Date();
                return (
                  <div
                    key={bin.id}
                    className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${expired ? 'bg-[var(--color-cream)]' : 'bg-[var(--color-surface)]'}`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <code className="font-bold text-[var(--color-ink)]">{bin.id}</code>
                        {expired ? (
                          <span className="neo-badge neo-badge-pink !text-xs !py-0.5 !px-2">Kedaluwarsa</span>
                        ) : (
                          <span className="neo-badge neo-badge-green !text-xs !py-0.5 !px-2">
                            {timeUntilExpiry(bin.expiresAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                        {bin.fileCount} file &bull; {formatBytes(bin.totalSize)} &bull; Dibuat {formatDate(bin.createdAt)}
                      </p>
                    </div>

                    <div className="flex gap-2 shrink-0">
                      <Link
                        href={`/b/${bin.id}`}
                        aria-label={`Lihat bin ${bin.id}`}
                        className="neo-btn neo-btn-sm no-underline"
                      >
                        <Eye size={14} aria-hidden="true" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => deleteBin(bin.id)}
                        aria-label={`Hapus bin ${bin.id}`}
                        className="neo-btn neo-btn-sm neo-btn-pink"
                      >
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  );
}
