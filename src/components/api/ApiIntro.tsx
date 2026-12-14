'use client';

import { useEffect, useState } from 'react';
import { Terminal, KeyRound } from 'lucide-react';
import CodeBlock from '@/components/CodeBlock';
import { useLang } from '@/lib/i18n';

const ENDPOINTS: { m: 'GET' | 'POST' | 'PUT' | 'DELETE'; path: string; key: string }[] = [
  { m: 'POST', path: '/api/bins', key: 'api.create.title' },
  { m: 'GET', path: '/api/bins/:id', key: 'api.get.title' },
  { m: 'POST', path: '/api/bins/:id/files', key: 'api.upload.step1' },
  { m: 'PUT', path: '{uploadUrl}', key: 'api.upload.step2' },
  { m: 'GET', path: '/b/:id/:filename', key: 'api.download.title' },
  { m: 'GET', path: '/api/bins/:id/zip', key: 'api.zip.title' },
  { m: 'DELETE', path: '/api/bins/:id/files/:fileId', key: 'api.delfile.title' },
  { m: 'DELETE', path: '/api/bins/:id', key: 'api.delbin.title' },
];

export default function ApiIntro() {
  const { t } = useLang();
  const [base, setBase] = useState('{{BASE}}');

  useEffect(() => {
    setBase(window.location.origin.replace(/\/$/, ''));
  }, []);

  return (
    <>
      <section id="base-url" className="neo-card-static neo-card-blue scroll-mt-[132px]">
        <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-3">
          <Terminal size={20} aria-hidden="true" className="shrink-0" />
          <span>{t('api.base.title')}</span>
        </h2>
        <p className="text-[15px] leading-relaxed text-[var(--color-ink-soft)] mb-3">{t('api.base.desc')}</p>
        <CodeBlock code={base} label="base url" />
      </section>

      <section id="auth" className="neo-card-static neo-card-pink scroll-mt-[132px]">
        <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-3">
          <KeyRound size={20} aria-hidden="true" className="shrink-0" />
          <span>{t('api.auth.title')}</span>
        </h2>
        <p className="text-[15px] leading-relaxed text-[var(--color-ink-soft)] mb-3">{t('api.auth.desc')}</p>
        <CodeBlock code={`X-Owner-Key: <ownerKey>`} label="header" />
      </section>

      <section id="overview" className="neo-card-static neo-card-yellow scroll-mt-[132px]">
        <h2 className="neo-heading text-xl mb-4">{t('api.endpoints.title')}</h2>
        <div className="space-y-2">
          {ENDPOINTS.map((e) => (
            <div
              key={e.path + e.m}
              className="flex items-center gap-3 flex-wrap bg-[var(--color-surface)] text-[var(--color-ink)] border-[2px] border-[var(--color-on-accent)] rounded-lg px-3 py-2"
            >
              <span className={`neo-method neo-method-${e.m.toLowerCase()}`}>{e.m}</span>
              <span className="neo-path !bg-transparent !border-0 !shadow-none !p-0">{e.path}</span>
              <span className="text-xs font-medium text-[var(--color-ink-muted)] ml-auto">{t(e.key as never)}</span>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
