'use client';

import { Cloud, Download, Clock, Shield, Folder, ArrowUpRight } from 'lucide-react';
import { useLang } from '@/lib/i18n';

export default function FeaturesSection() {
  const { t } = useLang();

  const capabilities = [
    { icon: Download, title: t('features.f2.title'), desc: t('features.f2.desc') },
    { icon: Clock, title: t('features.f3.title'), desc: t('features.f3.desc') },
    { icon: Shield, title: t('features.f4.title'), desc: t('features.f4.desc') },
    { icon: Folder, title: t('features.f5.title'), desc: t('features.f5.desc') },
  ];

  return (
    <section className="neo-container pt-4 pb-12 md:pt-6 md:pb-16" aria-labelledby="features-heading">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-2 mb-6">
        <h2 id="features-heading" className="neo-heading text-3xl md:text-4xl text-[var(--color-ink)]">
          {t('features.title')}
        </h2>
        <p className="text-base font-medium text-[var(--color-ink-muted)]">
          {t('features.subtitle')}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-5 neo-card-static neo-card-yellow flex flex-col justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 font-bold text-sm mb-3 text-[var(--color-on-accent)]">
              <ArrowUpRight size={18} aria-hidden="true" />
              <span>01</span>
            </div>
            <h3 className="neo-heading text-2xl mb-2.5 text-[var(--color-on-accent)]">
              {t('features.f6.title')}
            </h3>
            <p className="text-[15px] leading-relaxed text-[var(--color-on-accent-soft)]">
              {t('features.f6.desc')}
            </p>
          </div>

          <div className="border-t-[2.5px] border-[var(--color-on-accent)] pt-5">
            <div className="flex items-center gap-2 mb-2 text-[var(--color-on-accent)]">
              <Cloud size={18} aria-hidden="true" />
              <h3 className="neo-heading text-lg">
                {t('features.f1.title')}
              </h3>
            </div>
            <p className="text-[15px] leading-relaxed text-[var(--color-on-accent-soft)]">
              {t('features.f1.desc')}
            </p>
          </div>
        </div>

        <div className="lg:col-span-7 neo-card-static !p-0 overflow-hidden grid grid-cols-1 sm:grid-cols-2">
          {capabilities.map((item, idx) => {
            const Icon = item.icon;
            const borderClasses = [
              'border-b-[2px] sm:border-r-[2px]',
              'border-b-[2px]',
              'border-b-[2px] sm:border-b-0 sm:border-r-[2px]',
              '',
            ][idx];

            return (
              <div
                key={item.title}
                className={`p-6 border-[var(--color-ink)] ${borderClasses}`}
              >
                <div className="flex items-center gap-2.5 mb-2.5">
                  <Icon size={18} aria-hidden="true" className="shrink-0 text-[var(--color-ink)]" />
                  <h3 className="neo-heading text-lg text-[var(--color-ink)]">{item.title}</h3>
                </div>
                <p className="text-[15px] leading-relaxed text-[var(--color-ink-muted)]">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
