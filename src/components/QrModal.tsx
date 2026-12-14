'use client';

import { QRCodeCanvas } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Copy, CheckCircle2, QrCode } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useLang } from '@/lib/i18n';
import { useToast } from './Toast';

interface QrModalProps {
  open: boolean;
  url: string;
  title?: string;
  onClose: () => void;
}

export default function QrModal({ open, url, title, onClose }: QrModalProps) {
  const { t } = useLang();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    triggerRef.current = document.activeElement as HTMLElement | null;
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      triggerRef.current?.focus?.();
    };
  }, [open, onClose]);

  const copy = () => {
    navigator.clipboard.writeText(url);
    setCopied(true);
    toast(t('success.copy'), 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="qr-modal-title"
          className="fixed inset-0 z-[9000] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
        >
          <div className="absolute inset-0 bg-[var(--color-ink)]/40 backdrop-blur-[2px]" />

          <motion.div
            className="relative neo-card-static neo-card-yellow w-full max-w-[380px] !p-7 text-center"
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.16 }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              ref={closeBtnRef}
              type="button"
              onClick={onClose}
              className="absolute -top-4 -right-4 w-11 h-11 neo-btn !p-0 justify-center rounded-full neo-btn-pink"
              aria-label={t('qr.close')}
            >
              <X size={18} aria-hidden="true" />
            </button>

            <h3 id="qr-modal-title" className="neo-heading text-xl mb-1 flex items-center justify-center gap-2">
              <QrCode size={20} aria-hidden="true" /> {t('qr.title')}
            </h3>
            {title && (
              <p className="font-mono text-sm font-bold text-[var(--color-ink-soft)] mb-4 truncate">
                {title}
              </p>
            )}

            <div className="inline-block bg-white border-[2.5px] border-[var(--color-on-accent)] rounded-2xl p-4 shadow-[4px_4px_0_var(--color-on-accent)] mb-4">
              <QRCodeCanvas
                value={url}
                size={220}
                level="M"
                bgColor="#FFFFFF"
                fgColor="#111111"
                marginSize={1}
              />
            </div>

            <p className="text-xs font-medium text-[var(--color-ink-soft)] mb-4">{t('qr.scan_hint')}</p>

            <div className="flex items-center gap-2">
              <code className="flex-1 min-w-0 truncate text-left text-xs font-mono bg-[var(--color-surface)] border-[2px] border-[var(--color-on-accent)] rounded-lg px-3 py-2.5 text-[var(--color-ink)]">
                {url}
              </code>
              <button
                type="button"
                onClick={copy}
                aria-label={t('qr.copy_url')}
                className="neo-btn neo-btn-sm neo-btn-green shrink-0"
              >
                {copied ? <CheckCircle2 size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
