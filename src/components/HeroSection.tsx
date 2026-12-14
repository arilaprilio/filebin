'use client';

import { useLang } from '@/lib/i18n';

export default function HeroSection() {
  const { t } = useLang();

  return (
    <section className="neo-container pt-8 pb-5 md:pt-12 md:pb-7">
      <div className="max-w-3xl mx-auto text-center">
        <h1 className="neo-heading text-4xl sm:text-5xl md:text-7xl mb-4 text-[var(--color-ink)]">
          {t('hero.title1')}{' '}
          <span className="neo-highlight rotate-[-1.5deg]">
            {t('hero.title2')}
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-[var(--color-ink-muted)] max-w-2xl mx-auto leading-relaxed">
          {t('hero.subtitle')}{' '}
          <span className="bg-[var(--color-neo-green)] text-[var(--color-on-accent)] px-2 py-0.5 rounded-md font-bold inline-block">
            {t('hero.powered')}
          </span>
          .
        </p>
      </div>
    </section>
  );
}
