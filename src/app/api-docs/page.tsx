'use client';

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import ApiIntro from '@/components/api/ApiIntro';
import ApiEndpoints from '@/components/api/ApiEndpoints';
import ApiMeta from '@/components/api/ApiMeta';
import ApiToc from '@/components/api/ApiToc';
import { useLang } from '@/lib/i18n';

export default function ApiDocsPage() {
  const { t } = useLang();

  return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-8 md:py-12">
        <div className="max-w-[1040px] mx-auto">
          <ApiToc variant="chips" />

          <div className="max-w-[820px] mx-auto lg:max-w-none">
            <div className="mt-4 lg:mt-0">
              <Link href="/" className="neo-btn neo-btn-sm no-underline mb-6 inline-flex">
                <ArrowLeft size={14} aria-hidden="true" /> {t('api.home')}
              </Link>
            </div>

            <div className="mb-8">
              <h1 className="neo-heading text-4xl md:text-5xl mb-2">{t('api.title')}</h1>
              <p className="neo-handwriting text-2xl text-[var(--color-ink-muted)]">{t('api.lead')}</p>
            </div>

            <div className="lg:flex lg:gap-6 lg:items-start">
              <aside className="hidden lg:block w-[210px] shrink-0 self-start sticky top-[92px]">
                <ApiToc />
              </aside>

              <div className="flex-1 min-w-0 space-y-4">
                <ApiIntro />
                <ApiEndpoints />
                <ApiMeta />
              </div>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
