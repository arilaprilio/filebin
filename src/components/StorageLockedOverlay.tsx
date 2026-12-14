'use client';

import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { formatBytes } from '@/lib/utils';
import { useLang } from '@/lib/i18n';

export interface StorageStatusClient {
  limitBytes: number;
  usedBytes: number;
  remainingBytes: number;
  thresholdBytes: number;
  uploadsDisabled: boolean;
}

function ChainStrand({ angle }: { angle: number }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 w-[150%] -translate-x-1/2 -translate-y-1/2"
      style={{ transform: `translate(-50%, -50%) rotate(${angle}deg)` }}
    >
      <svg
        viewBox="0 0 960 36"
        className="w-full h-8 sm:h-9 drop-shadow-[0_3px_0_var(--color-ink)]"
        preserveAspectRatio="xMidYMid slice"
      >
        {Array.from({ length: 16 }).map((_, idx) => {
          const x = idx * 60;
          const fill = idx % 2 === 0 ? 'var(--color-neo-yellow)' : 'var(--color-surface-subtle)';
          return (
            <g key={idx}>
              <rect
                x={x + 4}
                y={6}
                width={44}
                height={24}
                rx={12}
                fill={fill}
                stroke="var(--color-ink)"
                strokeWidth={4}
              />
              <rect
                x={x + 15}
                y={13}
                width={22}
                height={10}
                rx={5}
                fill="var(--color-cream)"
                stroke="var(--color-ink)"
                strokeWidth={3}
              />
              <rect
                x={x + 40}
                y={14}
                width={24}
                height={8}
                rx={4}
                fill="var(--color-ink)"
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export default function StorageLockedOverlay({
  status,
  compact = false,
  children,
}: {
  status: StorageStatusClient | null;
  compact?: boolean;
  children: ReactNode;
}) {
  const { t } = useLang();

  if (!status?.uploadsDisabled) {
    return <>{children}</>;
  }

  const usedPercent = status.limitBytes > 0
    ? Math.min(100, Math.round((status.usedBytes / status.limitBytes) * 100))
    : 100;

  return (
    <div className="relative overflow-hidden rounded-[20px]">
      <div
        aria-hidden="true"
        inert
        className="opacity-30 pointer-events-none select-none"
      >
        {children}
      </div>

      <div className="absolute inset-0 z-10 flex items-center justify-center p-4 bg-[var(--color-cream)]/45">
        <ChainStrand angle={compact ? -9 : -14} />
        <ChainStrand angle={compact ? 9 : 14} />

        <div
          role="status"
          aria-live="polite"
          className={`relative z-20 neo-card-static w-full ${compact ? 'max-w-lg !p-5' : 'max-w-md !p-6'} text-center`}
        >
          <div className="w-14 h-14 bg-[var(--color-neo-pink)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-2xl flex items-center justify-center shadow-[4px_4px_0_var(--color-ink)] rotate-[-4deg] mx-auto mb-3.5">
            <Lock size={26} aria-hidden="true" />
          </div>

          <h2 className="neo-heading text-xl sm:text-2xl text-[var(--color-ink)] mb-2">
            {t('storage.locked_title')}
          </h2>

          <p className="text-sm text-[var(--color-ink-muted)] leading-relaxed mb-4">
            {t('storage.locked_desc')}
          </p>

          <div className="border-[2px] border-[var(--color-ink)] rounded-xl bg-[var(--color-cream)] p-3 text-left">
            <div className="flex items-center justify-between gap-2 text-xs font-bold text-[var(--color-ink)] mb-1.5 flex-wrap">
              <span>{t('storage.remaining')}: {formatBytes(status.remainingBytes)}</span>
              <span className="text-[var(--color-ink-muted)]">{t('storage.minimum')}: {formatBytes(status.thresholdBytes)}</span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={usedPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t('storage.locked_title')}
              className="neo-progress !h-3.5"
            >
              <div
                className="h-full rounded-full bg-[var(--color-neo-pink)]"
                style={{ width: `${usedPercent}%` }}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
