'use client';

import Link from 'next/link';
import {
  ArrowLeft, FileText, Shield, AlertTriangle,
  Scale, RefreshCw, CheckCircle
} from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useLang } from '@/lib/i18n';

export default function TermsPage() {
  const { t } = useLang();

  const sections = [
    {
      icon: FileText,
      title: t('terms.content.title'),
      color: 'neo-card-yellow',
      textClass: 'text-[var(--color-on-accent-soft)]',
      content: <p>{t('terms.content.desc')}</p>,
    },
    {
      icon: Shield,
      title: t('terms.backup.title'),
      color: '',
      textClass: 'text-[var(--color-ink-muted)]',
      content: <p>{t('terms.backup.desc')}</p>,
    },
    {
      icon: AlertTriangle,
      title: t('terms.prohibited.title'),
      color: 'neo-card-pink',
      textClass: 'text-[var(--color-on-accent-soft)]',
      content: (
        <div>
          <p className="mb-2">{t('terms.prohibited.desc')}</p>
          <ul className="space-y-1.5">
            {(['terms.prohibited.1', 'terms.prohibited.2', 'terms.prohibited.3', 'terms.prohibited.4', 'terms.prohibited.5', 'terms.prohibited.6'] as const).map(key => (
              <li key={key} className="flex items-start gap-2">
                <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--color-on-accent)] shrink-0" />
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
        </div>
      ),
    },
    {
      icon: Scale,
      title: t('terms.liability.title'),
      color: 'neo-card-blue',
      textClass: 'text-[var(--color-on-accent-soft)]',
      content: <p>{t('terms.liability.desc')}</p>,
    },
    {
      icon: RefreshCw,
      title: t('terms.changes.title'),
      color: 'neo-card-green',
      textClass: 'text-[var(--color-on-accent-soft)]',
      content: <p>{t('terms.changes.desc')}</p>,
    },
    {
      icon: CheckCircle,
      title: t('terms.acceptance.title'),
      color: '',
      textClass: 'text-[var(--color-ink-muted)]',
      content: <p>{t('terms.acceptance.desc')}</p>,
    },
  ];

  return (
    <>
      <Navbar />
      <main id="main-content" className="neo-container py-10 md:py-14">
        <div className="max-w-[760px] mx-auto">
          <Link href="/" className="neo-btn neo-btn-sm no-underline mb-6 inline-flex">
            <ArrowLeft size={14} aria-hidden="true" /> {t('about.home')}
          </Link>

          <div className="mb-8">
            <h1 className="neo-heading text-4xl md:text-5xl mb-2">{t('terms.title')}</h1>
            <p className="neo-handwriting text-2xl text-[var(--color-ink-muted)]">
              {t('terms.lead')}
            </p>
          </div>

          <div className="neo-card-static bg-[var(--color-cream)] mb-4">
            <p className="text-[15px] leading-relaxed text-[var(--color-ink-muted)]">{t('terms.intro')}</p>
          </div>

          <div className="space-y-4">
            {sections.map((section) => {
              const Icon = section.icon;
              return (
                <section key={section.title} className={`neo-card-static ${section.color}`}>
                  <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-3">
                    <Icon size={20} aria-hidden="true" className="shrink-0" />
                    <span>{section.title}</span>
                  </h2>
                  <div className={`text-[15px] leading-relaxed ${section.textClass}`}>
                    {section.content}
                  </div>
                </section>
              );
            })}
          </div>

          <p className="text-sm font-medium text-[var(--color-ink-muted)] mt-6 text-center">
            {t('terms.updated')}: October 24, 2025
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
