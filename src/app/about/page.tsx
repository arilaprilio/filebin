'use client';

import Link from 'next/link';
import { Globe, Upload, Shield, Server, Code2, ArrowLeft, HelpCircle } from 'lucide-react';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import { useLang } from '@/lib/i18n';

const techStack = [
  { name: 'Next.js 16', desc: 'React framework', url: 'https://nextjs.org', license: 'MIT' },
  { name: 'Tailwind CSS v4', desc: 'Utility-first CSS', url: 'https://tailwindcss.com', license: 'MIT' },
  { name: 'Framer Motion', desc: 'Animation library', url: 'https://motion.dev', license: 'MIT' },
  { name: 'Storj', desc: 'Decentralized storage (S3)', url: 'https://storj.io', license: 'AGPL-3.0' },
  { name: 'Firebase', desc: 'Firestore database', url: 'https://firebase.google.com', license: 'Apache 2.0' },
  { name: 'Lucide React', desc: 'Icon library', url: 'https://lucide.dev', license: 'ISC' },
  { name: 'JSZip', desc: 'ZIP generation', url: 'https://stuk.github.io/jszip/', license: 'MIT' },
  { name: 'AWS SDK', desc: 'S3 client for Storj', url: 'https://github.com/aws/aws-sdk-js-v3', license: 'Apache 2.0' },
];

export default function AboutPage() {
  const { t } = useLang();

  const cards = [
    {
      icon: Globe,
      title: t('about.what.title'),
      color: 'neo-card-yellow',
      mutedClass: 'text-[var(--color-on-accent-soft)]',
      content: <p>{t('about.what.desc')}</p>,
    },
    {
      icon: Upload,
      title: t('about.how.title'),
      color: '',
      mutedClass: 'text-[var(--color-ink-muted)]',
      content: (
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>{t('about.how.1')}</li>
          <li>{t('about.how.2')}</li>
          <li>{t('about.how.3')}</li>
          <li>{t('about.how.4')}</li>
          <li>{t('about.how.5')}</li>
        </ol>
      ),
    },
    {
      icon: HelpCircle,
      title: t('about.why.title'),
      color: 'neo-card-blue',
      mutedClass: 'text-[var(--color-on-accent-soft)]',
      content: <p>{t('about.why.desc')}</p>,
    },
    {
      icon: Shield,
      title: t('about.principles.title'),
      color: 'neo-card-pink',
      mutedClass: 'text-[var(--color-on-accent-soft)]',
      content: (
        <ul className="space-y-1.5">
          {(['about.principles.1', 'about.principles.2', 'about.principles.3', 'about.principles.4', 'about.principles.5'] as const).map(key => (
            <li key={key} className="flex items-start gap-2">
              <span aria-hidden="true" className="mt-2 w-1.5 h-1.5 rounded-full bg-[var(--color-on-accent)] shrink-0" />
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      ),
    },
    {
      icon: Server,
      title: t('about.tech.title'),
      color: 'neo-card-green',
      mutedClass: 'text-[var(--color-on-accent-soft)]',
      content: (
        <div>
          <p className="mb-3">{t('about.tech.desc')}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {techStack.map(tech => (
              <a
                key={tech.name}
                href={tech.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-2 min-h-[44px] border-[2px] border-[var(--color-on-accent)] rounded-lg px-3 py-2 bg-[var(--color-surface)] no-underline hover:bg-[var(--color-cream)] transition-colors"
              >
                <div className="min-w-0">
                  <span className="font-bold text-sm text-[var(--color-ink)] block sm:inline">{tech.name}</span>
                  <span className="text-xs text-[var(--color-ink-muted)] sm:ml-1.5 block sm:inline">{tech.desc}</span>
                </div>
                <span className="text-xs font-bold text-[var(--color-ink-muted)] shrink-0">{tech.license}</span>
              </a>
            ))}
          </div>
        </div>
      ),
    },
    {
      icon: Code2,
      title: t('about.opensource.title'),
      color: '',
      mutedClass: 'text-[var(--color-ink-muted)]',
      content: (
        <div>
          <p className="mb-4">{t('about.opensource.desc')}</p>
          <div className="flex gap-2.5 flex-wrap">
            <a
              href="https://github.com/espebra/filebin2"
              target="_blank"
              rel="noopener noreferrer"
              className="neo-btn neo-btn-sm no-underline"
            >
              <Code2 size={14} aria-hidden="true" /> Filebin2 (Original)
            </a>
            <a
              href="https://github.com/arilaprilio/filebin"
              target="_blank"
              rel="noopener noreferrer"
              className="neo-btn neo-btn-sm neo-btn-green no-underline"
            >
              <Code2 size={14} aria-hidden="true" /> FileBin (This)
            </a>
          </div>
        </div>
      ),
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
            <h1 className="neo-heading text-4xl md:text-5xl mb-2">{t('about.title')}</h1>
            <p className="neo-handwriting text-2xl text-[var(--color-ink-muted)]">
              {t('about.lead')}
            </p>
          </div>

          <div className="space-y-4">
            {cards.map((card) => {
              const Icon = card.icon;
              return (
                <section key={card.title} className={`neo-card-static ${card.color}`}>
                  <h2 className="neo-heading text-xl flex items-center gap-2.5 mb-3">
                    <Icon size={20} aria-hidden="true" className="shrink-0" />
                    <span>{card.title}</span>
                  </h2>
                  <div className={`text-[15px] leading-relaxed ${card.mutedClass}`}>
                    {card.content}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
