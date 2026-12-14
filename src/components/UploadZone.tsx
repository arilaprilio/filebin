'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Upload, FileUp, Copy, ExternalLink, Loader2, CheckCircle2,
  XCircle, ArrowUpFromLine, AlertCircle, Pencil, Key, QrCode
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { UploadProgress } from '@/types';
import { MAX_FILE_SIZE } from '@/lib/utils';
import { useLang } from '@/lib/i18n';
import { showError, showConfirm } from '@/lib/swal';
import QrModal from '@/components/QrModal';
import StorageLockedOverlay, { type StorageStatusClient } from '@/components/StorageLockedOverlay';

export default function UploadZone() {
  const { t } = useLang();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [binId, setBinId] = useState<string | null>(null);
  const [uploads, setUploads] = useState<UploadProgress[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [customName, setCustomName] = useState('');
  const [nameError, setNameError] = useState('');
  const [customKey, setCustomKey] = useState('');
  const [keyError, setKeyError] = useState('');
  const [storageStatus, setStorageStatus] = useState<StorageStatusClient | null>(null);

  const refreshStorageStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/storage/status', { cache: 'no-store' });
      if (!res.ok) return;
      const data = await res.json() as StorageStatusClient;
      setStorageStatus(data);
    } catch {
      // Keep uploads available if status check fails transiently.
    }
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

  const uploadsLocked = Boolean(storageStatus?.uploadsDisabled);

  const validateName = (name: string): string => {
    if (!name) return '';
    if (name.length < 5) return t('upload.min_chars');
    if (name.length > 40) return t('upload.max_chars');
    if (!/^[a-zA-Z0-9]+$/.test(name)) return t('upload.alpha_only');
    return '';
  };

  const validateKey = (key: string): string => {
    if (!key) return '';
    if (key.length < 6) return t('upload.key_min');
    if (key.length > 64) return t('upload.key_max');
    if (!/^[a-zA-Z0-9]+$/.test(key)) return t('upload.key_alpha');
    return '';
  };

  const handleNameChange = (val: string) => {
    setCustomName(val);
    setNameError(validateName(val));
  };

  const handleKeyChange = (val: string) => {
    setCustomKey(val);
    setKeyError(validateKey(val));
  };

  const createBin = async (): Promise<string | null> => {
    const nameErr = validateName(customName);
    if (nameErr) { setNameError(nameErr); return null; }
    const keyErr = validateKey(customKey);
    if (keyErr) { setKeyError(keyErr); return null; }

    try {
      const res = await fetch('/api/bins', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: customName || undefined,
          key: customKey || undefined,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        if (res.status === 507) {
          await refreshStorageStatus();
          showError(t('err.storage_full'));
          return null;
        }
        const msg = res.status === 429
          ? `${t('err.rate_limit')}${data.retryAfter ? ` (${data.retryAfter}s)` : ''}`
          : (data.error || t('err.create_bin'));
        setNameError(msg);
        if (res.status === 429) showError(msg);
        return null;
      }

      if (data.ownerKey) {
        localStorage.setItem(`bin_key_${data.id}`, data.ownerKey);
      }

      return data.id;
    } catch {
      setNameError(t('err.connection'));
      showError(t('err.connection'));
      return null;
    }
  };

  const handleFiles = useCallback(async (files: FileList | File[]) => {
    if (uploadsLocked) return;
    const all = Array.from(files);
    if (all.length === 0) return;

    // Reject oversized files before creating a bin or requesting a presigned URL
    const fileArray = all.filter(f => f.size <= MAX_FILE_SIZE);
    const skipped = all.length - fileArray.length;
    if (skipped > 0) {
      showError(`${skipped} ${t('upload.file_skipped')}`, t('upload.file_too_large'));
    }
    if (fileArray.length === 0) return;

    setIsCreating(true);
    setNameError('');

    let currentBinId = binId;
    if (!currentBinId) {
      currentBinId = await createBin();
      if (!currentBinId) {
        setIsCreating(false);
        return;
      }
      setBinId(currentBinId);
      // Signals the bin page to poll while uploads are still in flight
      sessionStorage.setItem(`fb_uploading_${currentBinId}`, String(Date.now()));
    }

    setIsCreating(false);

    const batchTs = Date.now();
    const newUploads: UploadProgress[] = fileArray.map((f, i) => ({
      fileId: `temp-${batchTs}-${i}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: f.name,
      progress: 0,
      status: 'pending',
    }));
    setUploads(prev => [...prev, ...newUploads]);

    let errorCount = 0;

    const patchUpload = (tempId: string, patch: Partial<UploadProgress>) => {
      setUploads(prev => prev.map(item => (item.fileId === tempId ? { ...item, ...patch } : item)));
    };

    const uploadFile = async (file: File, tempId: string) => {
      patchUpload(tempId, { status: 'uploading', progress: 5 });

      try {
        const ownerKey = localStorage.getItem(`bin_key_${currentBinId}`) || '';
        const res = await fetch(`/api/bins/${currentBinId}/files`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Owner-Key': ownerKey,
          },
          body: JSON.stringify({
            fileName: file.name,
            fileSize: file.size,
            fileType: file.type || 'application/octet-stream',
          }),
        });

        if (!res.ok) {
          const err = await res.json().catch(() => ({}));
          if (res.status === 507) {
            await refreshStorageStatus();
            throw new Error(t('err.storage_full'));
          }
          if (res.status === 429) {
            throw new Error(`${t('err.rate_limit')}${err.retryAfter ? ` (${err.retryAfter}s)` : ''}`);
          }
          throw new Error(err.error || t('err.upload'));
        }

        const { uploadUrl, file: createdFile } = await res.json();
        const signedContentType = createdFile?.type || 'application/octet-stream';

        patchUpload(tempId, { progress: 10 });

        // Transfer bytes directly to Storj with the exact Content-Type signed by the server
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
            } else {
              reject(new Error(t('err.upload_storage')));
            }
          };
          xhr.onerror = () => reject(new Error(t('err.upload_storage')));
          xhr.send(file);
        });
      } catch (error) {
        patchUpload(tempId, {
          status: 'error',
          progress: 0,
          error: error instanceof Error ? error.message : t('err.upload'),
        });
        showError(error instanceof Error ? error.message : t('err.upload'));
        errorCount++;
      }
    };

    await Promise.all(fileArray.map((f, i) => uploadFile(f, newUploads[i].fileId)));
    sessionStorage.removeItem(`fb_uploading_${currentBinId}`);

    if (errorCount === 0 && currentBinId) {
      router.push(`/b/${currentBinId}`);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [binId, customName, customKey, uploadsLocked, refreshStorageStatus, router]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files.length > 0) {
      handleFiles(e.dataTransfer.files);
    }
  }, [handleFiles]);

  const copyLink = () => {
    if (!binId) return;
    navigator.clipboard.writeText(`${window.location.origin}/b/${binId}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const allDone = uploads.length > 0 && uploads.every(u => u.status === 'done');
  const isUploading = uploads.length > 0 && !allDone;

  const goToBin = async () => {
    if (!binId) return;
    if (isUploading) {
      const ok = await showConfirm(t('upload.leave_warning'), t('upload.leave_confirm'), t('upload.leave_yes'), t('upload.leave_no'));
      if (!ok) return;
      sessionStorage.removeItem(`fb_uploading_${binId}`);
    }
    router.push(`/b/${binId}`);
  };

  return (
    <div className="space-y-4">
      <StorageLockedOverlay status={storageStatus}>
        <div className="space-y-4">
          <input
            ref={fileInputRef}
            type="file"
            multiple
            disabled={uploadsLocked}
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
            disabled={isCreating || uploadsLocked}
            className={`neo-dropzone w-full block ${isDragging ? 'dragging' : ''}`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
          >
            <div className="flex flex-col items-center gap-4">
              <div className="w-16 h-16 bg-[var(--color-neo-yellow)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-2xl flex items-center justify-center shadow-[4px_4px_0_var(--color-ink)]">
                {isCreating ? (
                  <Loader2 size={32} aria-hidden="true" className="animate-spin" />
                ) : (
                  <Upload size={32} aria-hidden="true" />
                )}
              </div>

              <div>
                <p className="neo-heading text-xl sm:text-2xl mb-1.5">
                  {isDragging ? t('upload.drag_hot') : t('upload.drag')}
                </p>
                <p className="text-sm font-medium neo-dropzone-muted">
                  {t('upload.browse')} &bull; {t('upload.limits')}
                </p>
              </div>
            </div>
          </button>

          {!binId && (
            <div className="neo-card-static !p-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="custom-bin-name" className="flex items-center gap-2 text-sm font-bold mb-2 text-[var(--color-ink)]">
                    <Pencil size={14} aria-hidden="true" />
                    {t('upload.custom_name')}
                    <span className="font-medium text-[var(--color-ink-muted)]">({t('upload.optional')})</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-mono font-bold text-[var(--color-ink-muted)] shrink-0">/b/</span>
                    <input
                      id="custom-bin-name"
                      type="text"
                      disabled={uploadsLocked}
                      value={customName}
                      onChange={(e) => handleNameChange(e.target.value)}
                      placeholder={t('upload.placeholder')}
                      aria-invalid={Boolean(nameError)}
                      aria-describedby="custom-bin-name-hint"
                      className="neo-input"
                      maxLength={40}
                    />
                  </div>
                  {nameError ? (
                    <p id="custom-bin-name-hint" role="alert" className="text-[var(--color-error-text)] text-xs font-bold mt-2 flex items-center gap-1">
                      <AlertCircle size={13} aria-hidden="true" /> {nameError}
                    </p>
                  ) : customName ? (
                    <p id="custom-bin-name-hint" className="text-xs text-[var(--color-ink-muted)] mt-2 break-all">
                      {t('upload.url_preview')} {typeof window !== 'undefined' ? window.location.origin : ''}/b/{customName.toLowerCase()}
                    </p>
                  ) : (
                    <p id="custom-bin-name-hint" className="text-xs text-[var(--color-ink-muted)] mt-2">{t('upload.auto_hint')}</p>
                  )}
                </div>

                <div>
                  <label htmlFor="custom-owner-key" className="flex items-center gap-2 text-sm font-bold mb-2 text-[var(--color-ink)]">
                    <Key size={14} aria-hidden="true" />
                    {t('upload.custom_key')}
                    <span className="font-medium text-[var(--color-ink-muted)]">({t('upload.optional')})</span>
                  </label>
                  <input
                    id="custom-owner-key"
                    type="text"
                    disabled={uploadsLocked}
                    value={customKey}
                    onChange={(e) => handleKeyChange(e.target.value)}
                    placeholder={t('upload.key_placeholder')}
                    aria-invalid={Boolean(keyError)}
                    aria-describedby="custom-owner-key-hint"
                    className="neo-input font-mono"
                    maxLength={64}
                  />
                  {keyError ? (
                    <p id="custom-owner-key-hint" role="alert" className="text-[var(--color-error-text)] text-xs font-bold mt-2 flex items-center gap-1">
                      <AlertCircle size={13} aria-hidden="true" /> {keyError}
                    </p>
                  ) : (
                    <p id="custom-owner-key-hint" className="text-xs text-[var(--color-ink-muted)] mt-2">{t('upload.key_auto_hint')}</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </StorageLockedOverlay>

      <AnimatePresence>
        {binId && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.16 }}
            className="neo-card-static neo-card-yellow !p-5"
          >
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="neo-badge neo-badge-green">
                  <CheckCircle2 size={14} aria-hidden="true" /> {t('upload.created')}
                </span>
                <code className="font-bold text-lg text-[var(--color-on-accent)]">{binId}</code>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button type="button" onClick={copyLink} className="neo-btn neo-btn-sm">
                  {copied ? <CheckCircle2 size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                  {copied ? t('upload.copied') : t('upload.copy')}
                </button>
                <button type="button" onClick={() => setQrOpen(true)} className="neo-btn neo-btn-sm neo-btn-blue">
                  <QrCode size={14} aria-hidden="true" /> {t('qr.button')}
                </button>
                <button type="button" onClick={goToBin} className="neo-btn neo-btn-sm neo-btn-pink">
                  <ExternalLink size={14} aria-hidden="true" /> {t('upload.view')}
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {uploads.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="neo-heading text-lg flex items-center gap-1.5">
                {allDone
                  ? <><CheckCircle2 size={18} aria-hidden="true" /> {t('upload.all_done')}</>
                  : <><ArrowUpFromLine size={18} aria-hidden="true" /> {t('upload.uploading')}</>}
              </h2>
              <span className="neo-badge text-xs">
                {uploads.filter(u => u.status === 'done').length}/{uploads.length} {t('upload.done')}
              </span>
            </div>

            {uploads.map((upload) => (
              <div key={upload.fileId} className="neo-file-item">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="shrink-0">
                    {upload.status === 'done' && <CheckCircle2 size={20} aria-hidden="true" className="text-[var(--color-ink)]" />}
                    {upload.status === 'uploading' && <Loader2 size={20} aria-hidden="true" className="animate-spin text-[var(--color-ink)]" />}
                    {upload.status === 'pending' && <FileUp size={20} aria-hidden="true" className="text-[var(--color-ink-muted)]" />}
                    {upload.status === 'error' && <XCircle size={20} aria-hidden="true" className="text-[var(--color-error-text)]" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-sm truncate text-[var(--color-ink)]">{upload.fileName}</p>
                    {upload.status === 'error' && (
                      <p className="text-xs font-bold text-[var(--color-error-text)]">{upload.error}</p>
                    )}
                  </div>
                </div>

                {(upload.status === 'uploading' || upload.status === 'done') && (
                  <div className="w-full sm:w-36 shrink-0">
                    <div
                      role="progressbar"
                      aria-valuenow={upload.progress}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-label={upload.fileName}
                      className="neo-progress !h-4"
                    >
                      <div
                        className="neo-progress-bar"
                        style={{
                          width: `${upload.progress}%`,
                          background: upload.status === 'done' ? 'var(--color-neo-green)' : 'var(--color-neo-blue)',
                        }}
                      />
                    </div>
                    <p className="text-xs text-right mt-1 font-bold text-[var(--color-ink-muted)]">{upload.progress}%</p>
                  </div>
                )}
              </div>
            ))}

            {allDone && binId && (
              <div className="flex flex-col items-center gap-3 pt-3">
                <p className="text-sm font-bold text-[var(--color-ink-muted)] flex items-center gap-2">
                  <Loader2 size={16} aria-hidden="true" className="animate-spin" /> {t('upload.redirecting')}
                </p>
                <button type="button" onClick={goToBin} className="neo-btn neo-btn-lg neo-btn-green">
                  <ExternalLink size={18} aria-hidden="true" /> {t('upload.view_bin')}
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <QrModal
        open={qrOpen}
        url={`${typeof window !== 'undefined' ? window.location.origin : ''}/b/${binId}`}
        title={binId || ''}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
