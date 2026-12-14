'use client';

import Link from 'next/link';
import { ArrowLeft, BookOpen } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useLang } from '@/lib/i18n';

export default function NotFoundContent() {
  const { t } = useLang();

  return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-14 md:py-20 min-h-[60vh] flex items-center justify-center">
        <section className="neo-card-static w-full max-w-xl text-center">
          <p
            aria-hidden="true"
            className="neo-heading text-7xl sm:text-8xl tracking-tight text-[var(--color-ink)] mb-5 flex items-center justify-center gap-2 select-none"
          >
            <span>4</span>
            <span className="inline-block bg-[var(--color-neo-pink)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-2xl px-4 py-1 shadow-[4px_4px_0_var(--color-ink)] rotate-[-4deg]">
              0
            </span>
            <span>4</span>
          </p>

          <h1 className="neo-heading text-2xl sm:text-3xl text-[var(--color-ink)] mb-3">
            {t('notfound.title')}
          </h1>

          <p className="text-base text-[var(--color-ink-muted)] max-w-md mx-auto leading-relaxed mb-8">
            {t('notfound.desc')}
          </p>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-3">
            <Link href="/" className="neo-btn neo-btn-yellow">
              <ArrowLeft size={16} aria-hidden="true" />
              <span>{t('notfound.home')}</span>
            </Link>
            <Link href="/api-docs" className="neo-btn">
              <BookOpen size={16} aria-hidden="true" />
              <span>{t('notfound.api')}</span>
            </Link>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
