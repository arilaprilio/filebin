'use client';

import { useEffect, useState, useRef, useCallback, use } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Download, Trash2, Copy, CheckCircle2, Clock,
  Archive, ArrowLeft, Loader2, AlertTriangle, File,
  Package, FolderOpen, Lock, Unlock, Key, Shield, Eye, EyeOff,
  Plus, FileUp, XCircle, Link2, QrCode
} from 'lucide-react';
import JSZip from 'jszip';
import QrModal from '@/components/QrModal';
import StorageLockedOverlay, { type StorageStatusClient } from '@/components/StorageLockedOverlay';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ZipProgress from '@/components/ZipProgress';
import type { Bin, UploadProgress } from '@/types';
import { formatBytes, formatDate, timeUntilExpiry, getFileIcon, MAX_FILE_SIZE } from '@/lib/utils';
import { useLang } from '@/lib/i18n';
import { showError, showSuccess, showConfirm } from '@/lib/swal';
import { useToast } from '@/components/Toast';
import Swal from 'sweetalert2';

export default function BinPageContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { t } = useLang();
  const { toast } = useToast();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [bin, setBin] = useState<(Bin & { isOwner?: boolean }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [copiedFile, setCopiedFile] = useState<string | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [deletingBin, setDeletingBin] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [zipText, setZipText] = useState('');
  const [zipDone, setZipDone] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [showKey, setShowKey] = useState(false);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [storageStatus, setStorageStatus] = useState<StorageStatusClient | null>(null);

  const refreshStorageStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/storage/status', { cache: 'no-store' });
      if (!res.ok) return;
      setStorageStatus(await res.json() as StorageStatusClient);
    } catch { /* ignore */ }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/storage/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StorageStatusClient | null) => {
        if (active && data) setStorageStatus(data);
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  function getOwnerKey(): string {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(`bin_key_${id}`) || '';
  }

  useEffect(() => { fetchBin(); }, [id]);

  // Poll while another tab still has active uploads for this bin
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (!sessionStorage.getItem(`fb_uploading_${id}`)) return;

    let tries = 0;
    const timer = setInterval(async () => {
      if (!sessionStorage.getItem(`fb_uploading_${id}`) || tries > 80) {
        clearInterval(timer);
        setSyncing(false);
        return;
      }
      setSyncing(true);
      tries++;
      await fetchBin();
    }, 2500);

    return () => { clearInterval(timer); setSyncing(false); };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  async function fetchBin() {
    try {
      setLoading(true);
      const key = getOwnerKey();
      const res = await fetch(`/api/bins/${id}`, {
        headers: key ? { 'X-Owner-Key': key } : {},
      });
      if (res.status === 404) { setError('not_found'); return; }
      if (res.status === 410) { setError('expired'); return; }
      if (!res.ok) throw new Error();
      const data = await res.json();
      setBin(data);
      setIsOwner(data.isOwner || false);
    } catch {
      setError('load_failed');
    } finally {
      setLoading(false);
    }
  }

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    if (storageStatus?.uploadsDisabled) return;
    const all = Array.from(files);
    if (all.length === 0) return;

    const ownerKey = getOwnerKey();
    if (!ownerKey) { showError(t('err.not_owner')); return; }

    const fileArray = all.filter(f => f.size <= MAX_FILE_SIZE);
    const skipped = all.length - fileArray.length;
    if (skipped > 0) {
      showError(`${skipped} ${t('upload.file_skipped')}`, t('upload.file_too_large'));
    }
    if (fileArray.length === 0) return;

    const batchTs = Date.now();
    const newUploads: UploadProgress[] = fileArray.map((f, i) => ({
      fileId: `up-${batchTs}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: f.name,
      progress: 0,
      status: 'pending',
    }));
    setUploads(prev => [...prev, ...newUploads]);

    const patchUpload = (tempId: string, patch: Partial<UploadProgress>) => {
      setUploads(prev => prev.map(item => (item.fileId === tempId ? { ...item, ...patch } : item)));
    };

    for (let idx = 0; idx < fileArray.length; idx++) {
      const file = fileArray[idx];
      const tempId = newUploads[idx].fileId;

      patchUpload(tempId, { status: 'uploading', progress: 5 });

      try {
        const res = await fetch(`/api/bins/${id}/files`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Owner-Key': ownerKey },
          body: JSON.stringify({ fileName: file.name, fileSize: file.size, fileType: file.type || 'application/octet-stream' }),
        });
        if (!res.ok) {
          const e = await res.json().catch(() => ({}));
          if (res.status === 507) {
            await refreshStorageStatus();
            throw new Error(t('err.storage_full'));
          }
          if (res.status === 429) {
            throw new Error(`${t('err.rate_limit')}${e.retryAfter ? ` (${e.retryAfter}s)` : ''}`);
          }
          throw new Error(e.error || t('err.upload'));
        }
        const { uploadUrl, file: createdFile } = await res.json();
        const signedContentType = createdFile?.type || 'application/octet-stream';

        patchUpload(tempId, { progress: 10 });

        const xhr = new XMLHttpRequest();
        xhr.open('PUT', uploadUrl);
        xhr.setRequestHeader('Content-Type', signedContentType);
        xhr.upload.onprogress = (e) => {
          if (e.lengthComputable) {
            const pct = Math.round(10 + (e.loaded / e.total) * 90);
            patchUpload(tempId, { progress: pct });
          }
        };

        await new Promise<void>((resolve, reject) => {
          xhr.onload = () => {
            if (xhr.status >= 200 && xhr.status < 300) {
              patchUpload(tempId, { status: 'done', progress: 100 });
              resolve();
            } else reject(new Error(t('err.upload_storage')));
          };
          xhr.onerror = () => reject(new Error(t('err.upload_storage')));
          xhr.send(file);
        });
      } catch (err) {
        patchUpload(tempId, {
          status: 'error',
          progress: 0,
          error: err instanceof Error ? err.message : t('err.upload'),
        });
        showError(err instanceof Error ? err.message : t('err.upload'));
      }
    }

    await fetchBin();
    await refreshStorageStatus();
    setTimeout(() => setUploads(prev => prev.filter(u => u.status !== 'done')), 3000);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, storageStatus?.uploadsDisabled, refreshStorageStatus]);

  const handleDragOver = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);
  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault(); setIsDragging(false);
    if (e.dataTransfer.files.length > 0) handleFiles(e.dataTransfer.files);
  }, [handleFiles]);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true); toast(t('success.copy'), 'success');
    setTimeout(() => setCopied(false), 2000);
  }

  function copyOwnerKey() {
    const key = getOwnerKey();
    if (key) { navigator.clipboard.writeText(key); toast(t('owner.copy_key'), 'success'); }
  }

  function copyFileLink(fileId: string, fileName: string) {
    navigator.clipboard.writeText(`${window.location.origin}/b/${id}/${encodeURIComponent(fileName)}`);
    setCopiedFile(fileId);
    toast(t('success.copy'), 'success');
    setTimeout(() => setCopiedFile(null), 2000);
  }

  async function unlockBin() {
    const { value: key } = await Swal.fire({
      customClass: { popup: 'neo-swal-popup', title: 'neo-swal-title', htmlContainer: 'neo-swal-html', confirmButton: 'neo-swal-confirm', cancelButton: 'neo-swal-cancel', actions: 'neo-swal-actions', input: 'neo-input' },
      buttonsStyling: false, title: t('owner.unlock'), text: t('owner.unlock_desc'),
      input: 'text', inputPlaceholder: t('owner.key_placeholder'),
      showCancelButton: true, confirmButtonText: t('confirm.yes'), cancelButtonText: t('confirm.no'), reverseButtons: true,
    });
    if (!key) return;
    const res = await fetch(`/api/bins/${id}`, { headers: { 'X-Owner-Key': key } });
    const data = await res.json();
    if (data.isOwner) {
      localStorage.setItem(`bin_key_${id}`, key);
      setIsOwner(true); showSuccess(t('owner.unlocked'));
    } else { showError(t('owner.wrong_key')); }
  }

  async function deleteFile(fileId: string) {
    const ok = await showConfirm(t('confirm.delete_file'), t('confirm.delete_file_desc'), t('confirm.delete_yes'), t('confirm.no'));
    if (!ok) return;
    setDeleting(fileId);
    try {
      const res = await fetch(`/api/bins/${id}/files/${fileId}`, { method: 'DELETE', headers: { 'X-Owner-Key': getOwnerKey() } });
      if (res.status === 403) { showError(t('err.not_owner')); return; }
      if (!res.ok) throw new Error();
      toast(t('success.delete_file'), 'success'); await fetchBin(); await refreshStorageStatus();
    } catch { showError(t('err.delete_file')); }
    finally { setDeleting(null); }
  }

  async function deleteBin() {
    const ok = await showConfirm(t('confirm.delete_bin'), t('confirm.delete_bin_desc'), t('confirm.delete_yes'), t('confirm.no'));
    if (!ok) return;
    setDeletingBin(true);
    try {
      const res = await fetch(`/api/bins/${id}`, { method: 'DELETE', headers: { 'X-Owner-Key': getOwnerKey() } });
      if (res.status === 403) { showError(t('err.not_owner')); setDeletingBin(false); return; }
      if (!res.ok) throw new Error();
      localStorage.removeItem(`bin_key_${id}`);
      toast(t('success.delete_bin'), 'success'); router.push('/');
    } catch { showError(t('err.delete_bin')); setDeletingBin(false); }
  }

  async function downloadZip() {
    const ok = await showConfirm(t('confirm.zip'), t('confirm.zip_desc'), t('confirm.download_yes'), t('confirm.no'));
    if (!ok) return;
    setZipping(true); setZipDone(false); setZipText(t('zip.preparing'));
    try {
      const res = await fetch(`/api/bins/${id}/zip`);
      if (!res.ok) throw new Error();
      const { files } = await res.json();
      const zip = new JSZip();
      for (let i = 0; i < files.length; i++) {
        setZipText(`${t('zip.downloading')} ${i + 1} ${t('zip.of')} ${files.length}: ${files[i].name}`);
        zip.file(files[i].name, await (await fetch(files[i].url)).blob());
      }
      setZipText(t('zip.creating'));
      const zipBlob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
      const url = URL.createObjectURL(zipBlob);
      const a = document.createElement('a'); a.href = url; a.download = `${id}.zip`; a.click();
      URL.revokeObjectURL(url);
      setZipDone(true); setZipText(t('zip.done'));
      setTimeout(() => { setZipping(false); setZipDone(false); }, 3000);
    } catch { showError(t('err.zip')); setZipping(false); }
  }

  if (loading) return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-24 text-center" aria-busy="true">
        <Loader2 size={44} aria-hidden="true" className="animate-spin inline-block" />
        <p className="mt-4 neo-heading text-xl">{t('bin.loading')}</p>
      </main>
      <Footer />
    </>
  );

  if (error) return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-20 text-center">
        <div className="w-16 h-16 bg-[var(--color-neo-pink)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-2xl flex items-center justify-center shadow-[4px_4px_0_var(--color-ink)] mx-auto mb-5">
          <AlertTriangle size={34} aria-hidden="true" />
        </div>
        <h1 className="neo-heading text-3xl mb-3">
          {error === 'expired' ? t('bin.expired') : t('bin.not_found')}
        </h1>
        <p className="text-[var(--color-ink-muted)] mb-8 max-w-md mx-auto">
          {error === 'expired' ? t('bin.expired_desc') : t('bin.not_found_desc')}
        </p>
        <Link href="/" className="neo-btn neo-btn-yellow">
          <ArrowLeft size={18} aria-hidden="true" /> {t('bin.go_home')}
        </Link>
      </main>
      <Footer />
    </>
  );

  if (!bin) return null;

  return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-10 pb-20 min-h-[60vh]">
        <Link href="/" className="neo-btn neo-btn-sm mb-6 inline-flex">
          <ArrowLeft size={14} aria-hidden="true" /> {t('bin.back')}
        </Link>

        <div className="neo-card-static neo-card-yellow !p-6 md:!p-8 mb-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 mb-2 flex-wrap">
                <h1 className="neo-heading text-2xl md:text-3xl flex items-center gap-2 break-all">
                  <Package size={26} aria-hidden="true" className="shrink-0" />
                  <span>{id}</span>
                </h1>
                <span className="neo-badge neo-badge-green text-xs">
                  <Clock size={12} aria-hidden="true" /> {timeUntilExpiry(bin.expiresAt)}
                </span>
                {isOwner ? (
                  <span className="neo-badge neo-badge-blue text-xs">
                    <Shield size={12} aria-hidden="true" /> {t('owner.badge')}
                  </span>
                ) : (
                  <span className="neo-badge text-xs">
                    <Eye size={12} aria-hidden="true" /> {t('owner.viewer')}
                  </span>
                )}
                {syncing && (
                  <span className="neo-badge neo-badge-pink text-xs">
                    <Loader2 size={12} aria-hidden="true" className="animate-spin" /> {t('bin.syncing')}
                  </span>
                )}
              </div>
              <p className="text-sm font-medium text-[var(--color-ink-soft)] mt-2">
                {t('bin.created')} {formatDate(bin.createdAt)} &bull; {bin.fileCount} file{bin.fileCount !== 1 ? 's' : ''} &bull; {formatBytes(bin.totalSize)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2.5 w-full md:w-auto md:shrink-0">
              <button type="button" onClick={copyLink} className="neo-btn neo-btn-sm">
                {copied ? <CheckCircle2 size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? t('upload.copied') : t('upload.copy')}
              </button>
              <button type="button" onClick={() => setQrOpen(true)} className="neo-btn neo-btn-sm">
                <QrCode size={14} aria-hidden="true" /> {t('qr.button')}
              </button>
              {bin.files.length > 0 && (
                <button type="button" onClick={downloadZip} disabled={zipping} className="neo-btn neo-btn-sm neo-btn-blue">
                  {zipping ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <Archive size={14} aria-hidden="true" />}
                  {t('bin.download_zip')}
                </button>
              )}
              {isOwner ? (
                <button type="button" onClick={deleteBin} disabled={deletingBin} className="neo-btn neo-btn-sm neo-btn-pink">
                  {deletingBin ? <Loader2 size={14} aria-hidden="true" className="animate-spin" /> : <Trash2 size={14} aria-hidden="true" />}
                  {t('bin.delete_bin')}
                </button>
              ) : (
                <button type="button" onClick={unlockBin} className="neo-btn neo-btn-sm neo-btn-green">
                  <Unlock size={14} aria-hidden="true" /> {t('owner.unlock')}
                </button>
              )}
            </div>
          </div>
        </div>

        {isOwner && getOwnerKey() && (
          <div className="neo-card-static neo-card-blue !p-4 mb-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-sm flex-wrap">
                <Key size={15} aria-hidden="true" />
                <span className="font-bold">{t('owner.key_label')}:</span>
                <code className="font-mono text-xs bg-[var(--color-surface)] px-2.5 py-1.5 rounded-lg border-[2px] border-[var(--color-on-accent)] text-[var(--color-ink)]">
                  {showKey ? getOwnerKey() : '••••••••••••'}
                </code>
                <button
                  type="button"
                  onClick={() => setShowKey(!showKey)}
                  aria-label={showKey ? t('bin.hide_key') : t('bin.show_key')}
                  aria-pressed={showKey}
                  className="neo-btn neo-btn-sm !px-2.5"
                >
                  {showKey ? <EyeOff size={15} aria-hidden="true" /> : <Eye size={15} aria-hidden="true" />}
                </button>
              </div>
              <button type="button" onClick={copyOwnerKey} className="neo-btn neo-btn-sm">
                <Copy size={14} aria-hidden="true" /> {t('owner.copy_key')}
              </button>
            </div>
            <p className="text-xs font-medium text-[var(--color-ink-soft)] mt-2">{t('owner.key_hint')}</p>
          </div>
        )}

        {!isOwner && (
          <div className="neo-card-static bg-[var(--color-cream)] !p-4 mb-4 flex items-center gap-3">
            <Lock size={16} aria-hidden="true" className="text-[var(--color-ink-muted)] shrink-0" />
            <p className="text-sm font-medium text-[var(--color-ink-muted)]">{t('owner.readonly_hint')}</p>
          </div>
        )}

        {isOwner && (
          <div className="mb-6">
            <StorageLockedOverlay status={storageStatus} compact>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  disabled={Boolean(storageStatus?.uploadsDisabled)}
                  tabIndex={-1}
                  aria-hidden="true"
                  className="sr-only"
                  onChange={(e) => {
                    if (e.target.files) handleFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  disabled={Boolean(storageStatus?.uploadsDisabled)}
                  className={`neo-dropzone w-full block !py-5 !px-5 ${isDragging ? 'dragging' : ''}`}
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <div className="flex items-center justify-center gap-3">
                    <div className="w-10 h-10 bg-[var(--color-neo-yellow)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-xl flex items-center justify-center shadow-[2px_2px_0_var(--color-ink)] shrink-0">
                      <Plus size={20} aria-hidden="true" />
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-sm">{t('bin.upload_files')}</p>
                      <p className="text-xs font-medium neo-dropzone-muted">
                        {t('upload.browse')} &bull; {t('upload.limits')}
                      </p>
                    </div>
                  </div>
                </button>
              </div>
            </StorageLockedOverlay>

            <AnimatePresence>
              {uploads.length > 0 && (
                <motion.div className="mt-3 space-y-2" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                  {uploads.map((up) => (
                    <div key={up.fileId} className="neo-file-item !py-3 !px-4">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <div className="shrink-0">
                          {up.status === 'done' && <CheckCircle2 size={16} aria-hidden="true" />}
                          {up.status === 'uploading' && <Loader2 size={16} aria-hidden="true" className="animate-spin" />}
                          {up.status === 'pending' && <FileUp size={16} aria-hidden="true" className="text-[var(--color-ink-muted)]" />}
                          {up.status === 'error' && <XCircle size={16} aria-hidden="true" className="text-[var(--color-error-text)]" />}
                        </div>
                        <p className="text-xs font-bold truncate">{up.fileName}</p>
                      </div>
                      {(up.status === 'uploading' || up.status === 'done') && (
                        <div className="w-full sm:w-24 shrink-0">
                          <div
                            role="progressbar"
                            aria-valuenow={up.progress}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={up.fileName}
                            className="neo-progress !h-3"
                          >
                            <div
                              className="neo-progress-bar"
                              style={{
                                width: `${up.progress}%`,
                                background: up.status === 'done' ? 'var(--color-neo-green)' : 'var(--color-neo-blue)',
                              }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {bin.files.length === 0 ? (
          <div className="neo-card-static text-center py-14">
            <File size={32} aria-hidden="true" className="mx-auto mb-3 text-[var(--color-ink-muted)]" />
            <h2 className="neo-heading text-xl mb-2">{t('bin.no_files')}</h2>
            <p className="text-sm text-[var(--color-ink-muted)] max-w-md mx-auto">
              {isOwner ? t('bin.no_files_desc') : t('bin.no_files_viewer')}
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <h2 className="neo-heading text-xl mb-4 flex items-center gap-2">
              <FolderOpen size={22} aria-hidden="true" /> {t('bin.files')} ({bin.files.length})
            </h2>
            {bin.files.map((file) => (
              <div key={file.id} className="neo-file-item">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <span className="shrink-0" aria-hidden="true">{getFileIcon(file.type)}</span>
                  <div className="min-w-0">
                    <p className="font-bold text-sm truncate text-[var(--color-ink)]">{file.name}</p>
                    <p className="text-xs font-medium text-[var(--color-ink-muted)]">
                      {formatBytes(file.size)} &bull; {formatDate(file.uploadedAt)}
                    </p>
                    {file.expiresAt && (
                      <p className="text-xs font-medium text-[var(--color-ink-muted)] flex items-center gap-1 mt-0.5">
                        <Clock size={11} aria-hidden="true" /> {t('bin.file_expires')}: {timeUntilExpiry(file.expiresAt)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex gap-2.5 shrink-0">
                  <a
                    href={`/b/${id}/${encodeURIComponent(file.name)}`}
                    aria-label={`${t('bin.download_file')}: ${file.name}`}
                    className="neo-btn neo-btn-sm neo-btn-green no-underline"
                  >
                    <Download size={15} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={() => copyFileLink(file.id, file.name)}
                    aria-label={`${t('bin.copy_file_link')}: ${file.name}`}
                    className="neo-btn neo-btn-sm neo-btn-yellow"
                  >
                    {copiedFile === file.id ? <CheckCircle2 size={15} aria-hidden="true" /> : <Link2 size={15} aria-hidden="true" />}
                  </button>
                  {isOwner && (
                    <button
                      type="button"
                      onClick={() => deleteFile(file.id)}
                      disabled={deleting === file.id}
                      aria-label={`${t('bin.delete_file')}: ${file.name}`}
                      className="neo-btn neo-btn-sm neo-btn-pink"
                    >
                      {deleting === file.id ? <Loader2 size={15} aria-hidden="true" className="animate-spin" /> : <Trash2 size={15} aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <ZipProgress visible={zipping} text={zipText} done={zipDone} />
      <QrModal
        open={qrOpen}
        url={`${typeof window !== 'undefined' ? window.location.origin : ''}/b/${id}`}
        title={id}
        onClose={() => setQrOpen(false)}
      />
      <Footer />
    </>
  );
}
