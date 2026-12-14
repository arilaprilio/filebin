'use client';

import { Gauge, OctagonAlert, Globe } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import { useLang } from '@/lib/i18n';

const LIMITS = [
  { k: 'Max file size', v: '500 MB' },
  { k: 'Max files / bin', v: '100' },
  { k: 'Bin expiry', v: '7 days' },
  { k: 'File expiry', v: '7 days' },
  { k: 'Bin name', v: '5-40, a-z 0-9' },
  { k: 'Owner key', v: '6-64, a-z 0-9' },
  { k: 'fileSize', v: 'integer > 0' },
];

const ERRORS: [string, string, string][] = [
  ['400', 'Invalid input / empty bin', 'Input tidak valid atau bin kosong'],
  ['401', 'Missing or wrong credential', 'Kredensial tidak ada atau salah'],
  ['403', 'Not the bin owner', 'Bukan pemilik bin'],
  ['404', 'Bin or file not found', 'Bin atau file tidak ditemukan'],
  ['409', 'Bin name already taken', 'Nama bin sudah dipakai'],
  ['410', 'Bin has expired (auto-deleted)', 'Bin kedaluwarsa (otomatis dihapus)'],
  ['500', 'Server error', 'Kesalahan server'],
];

const CORS_CONFIG = `{
  "CORSRules": [
    {
      "AllowedOrigins": ["*"],
      "AllowedMethods": ["PUT", "GET"],
      "AllowedHeaders": ["*"],
      "ExposeHeaders": ["ETag"]
    }
  ]
}`;

export default function ApiMeta() {
  const { t, lang } = useLang();

  return (
    <>
      <section id="limits" className="neo-card-static neo-card-green scroll-mt-[132px]">
        <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-4">
          <Gauge size={20} aria-hidden="true" className="shrink-0" />
          <span>{t('api.limits.title')}</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {LIMITS.map((l) => (
            <div
              key={l.k}
              className="flex items-center justify-between gap-2 bg-[var(--color-surface)] border-[2px] border-[var(--color-on-accent)] rounded-lg px-3 py-2"
            >
              <span className="text-xs font-bold text-[var(--color-ink-muted)]">{l.k}</span>
              <span className="text-sm font-bold font-mono text-[var(--color-ink)]">{l.v}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="errors" className="neo-card-static scroll-mt-[132px]">
        <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-4">
          <OctagonAlert size={20} aria-hidden="true" className="shrink-0" />
          <span>{t('api.errors.title')}</span>
        </h2>
        <div className="space-y-1.5">
          {ERRORS.map(([code, en, id]) => (
            <div
              key={code}
              className="flex items-start gap-3 bg-[var(--color-cream)] border-[2px] border-[var(--color-ink)] rounded-lg px-3 py-2"
            >
              <span className="neo-method neo-method-delete !min-w-[46px] shrink-0">{code}</span>
              <span className="text-sm font-medium text-[var(--color-ink)]">{lang === 'id' ? id : en}</span>
            </div>
          ))}
        </div>
      </section>

      <section id="cors" className="neo-card-static neo-card-yellow scroll-mt-[132px]">
        <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-3">
          <Globe size={20} aria-hidden="true" className="shrink-0" />
          <span>{t('api.cors.title')}</span>
        </h2>
        <p className="text-[15px] leading-relaxed text-[var(--color-ink-soft)] mb-3">{t('api.cors.desc')}</p>
        <CodeBlock code={CORS_CONFIG} label="cors.json" />
      </section>
    </>
  );
}
