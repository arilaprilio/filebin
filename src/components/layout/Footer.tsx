'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Pause, Play } from 'lucide-react';
import { useLang } from '@/lib/i18n';

function StarIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={`inline-block ${className}`} width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 0L14.59 8.41L23 12L14.59 15.59L12 24L9.41 15.59L1 12L9.41 8.41Z" />
    </svg>
  );
}

function DiamondIcon({ className = '' }: { className?: string }) {
  return (
    <svg aria-hidden="true" className={`inline-block ${className}`} width="10" height="10" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2L22 12L12 22L2 12Z" />
    </svg>
  );
}

export default function Footer() {
  const { t } = useLang();
  const [year, setYear] = useState(2025);
  const [paused, setPaused] = useState(false);

  useEffect(() => { setYear(new Date().getFullYear()); }, []);

  return (
    <>
      <div className={`neo-xmarq ${paused ? 'neo-xmarq-paused' : ''}`}>
        <div aria-hidden="true">
          <div className="neo-band neo-band-dark">
            <div className="neo-band-inner">
              {[...Array(2)].map((_, i) => (
                <span key={i}>
                  <span>DROP</span> <span><DiamondIcon /></span> <span>SHARE</span> <span><DiamondIcon /></span>
                  <span>DOWNLOAD</span> <span><DiamondIcon /></span> <span>REPEAT</span> <span><DiamondIcon /></span>
                  <span>DROP</span> <span><DiamondIcon /></span> <span>SHARE</span> <span><DiamondIcon /></span>
                  <span>DOWNLOAD</span> <span><DiamondIcon /></span> <span>REPEAT</span> <span><DiamondIcon /></span>
                </span>
              ))}
            </div>
          </div>
          <div className="neo-band neo-band-yellow neo-band-reverse">
            <div className="neo-band-inner">
              {[...Array(2)].map((_, i) => (
                <span key={i}>
                  <span>FILEBIN</span> <span><StarIcon /></span> <span>FREE</span> <span><StarIcon /></span>
                  <span>OPEN SOURCE</span> <span><StarIcon /></span> <span>SECURE</span> <span><StarIcon /></span>
                  <span>FILEBIN</span> <span><StarIcon /></span> <span>FREE</span> <span><StarIcon /></span>
                  <span>OPEN SOURCE</span> <span><StarIcon /></span> <span>SECURE</span> <span><StarIcon /></span>
                </span>
              ))}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-pressed={paused}
          aria-label={paused ? t('footer.play_marquee') : t('footer.pause_marquee')}
          className="neo-btn neo-btn-sm !p-0 w-11 h-11 absolute right-3 bottom-2 z-10"
        >
          {paused ? <Play size={15} aria-hidden="true" /> : <Pause size={15} aria-hidden="true" />}
        </button>
      </div>

      <footer>
        <div className={`neo-footer-band ${paused ? 'neo-footer-paused' : ''}`} aria-hidden="true">
          <div className="neo-footer-big">
            FILE<span className="neo-footer-outline">BIN</span>
          </div>
        </div>
        <div className="neo-footer-bar">
          <div className="neo-container flex justify-between items-center flex-wrap gap-3">
            <span>&copy; {year} FileBin &middot; {t('footer.copy')}</span>
            <nav aria-label="Footer navigation" className="flex items-center gap-1 sm:gap-2 flex-wrap">
              <Link href="/about" className="text-[var(--color-neo-yellow)] font-bold no-underline hover:underline px-2.5 py-2.5 min-h-[44px] inline-flex items-center">
                About
              </Link>
              <span aria-hidden="true" className="text-[var(--color-cream)]/40">/</span>
              <Link href="/api-docs" className="text-[var(--color-neo-yellow)] font-bold no-underline hover:underline px-2.5 py-2.5 min-h-[44px] inline-flex items-center">
                API
              </Link>
              <span aria-hidden="true" className="text-[var(--color-cream)]/40">/</span>
              <Link href="/terms" className="text-[var(--color-neo-yellow)] font-bold no-underline hover:underline px-2.5 py-2.5 min-h-[44px] inline-flex items-center">
                Terms
              </Link>
              <span aria-hidden="true" className="text-[var(--color-cream)]/40">/</span>
              <a
                href="https://github.com/arilaprilio/filebin"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-neo-yellow)] font-bold no-underline hover:underline px-2.5 py-2.5 min-h-[44px] inline-flex items-center"
              >
                GitHub
              </a>
            </nav>
          </div>
        </div>
      </footer>
    </>
  );
}
