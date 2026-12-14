'use client';

import { useEffect, useRef, useState } from 'react';
import { List } from 'lucide-react';
import { API_SECTIONS } from './sections';
import { useLang } from '@/lib/i18n';

const NAV_OFFSET = 100;

export default function ApiToc({ variant = 'sidebar' }: { variant?: 'sidebar' | 'chips' }) {
  const { t } = useLang();
  const [active, setActive] = useState(API_SECTIONS[0].id);
  const chipsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let ticking = false;

    const update = () => {
      ticking = false;
      let current = API_SECTIONS[0].id;
      for (const s of API_SECTIONS) {
        const el = document.getElementById(s.id);
        if (el && el.getBoundingClientRect().top <= NAV_OFFSET) {
          current = s.id;
        }
      }
      if (window.innerHeight + window.scrollY >= document.body.scrollHeight - 80) {
        current = API_SECTIONS[API_SECTIONS.length - 1].id;
      }
      setActive(current);
    };

    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  useEffect(() => {
    if (variant !== 'chips' || !chipsRef.current) return;
    const btn = chipsRef.current.querySelector<HTMLElement>(`[data-id="${active}"]`);
    btn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
  }, [active, variant]);

  const go = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (variant === 'chips') {
    return (
      <nav
        ref={chipsRef}
        aria-label={t('api.toc' as never)}
        className="lg:hidden sticky top-[74px] z-40 -mx-4 px-4 py-2 overflow-x-auto flex gap-2 bg-[var(--color-cream)] border-b-[2.5px] border-[var(--color-ink)] no-scrollbar"
      >
        {API_SECTIONS.map((s) => (
          <button
            key={s.id}
            type="button"
            data-id={s.id}
            aria-current={active === s.id ? 'location' : undefined}
            onClick={() => go(s.id)}
            className={`shrink-0 min-h-[44px] px-3.5 py-2 rounded-full border-[2px] border-[var(--color-ink)] text-xs font-bold transition-colors ${
              active === s.id
                ? 'bg-[var(--color-neo-yellow)] text-[var(--color-on-accent)] shadow-[2px_2px_0_var(--color-ink)]'
                : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:text-[var(--color-ink)]'
            }`}
          >
            {t(s.key as never)}
          </button>
        ))}
      </nav>
    );
  }

  return (
    <nav className="neo-card-static !p-4" aria-label={t('api.toc' as never)}>
      <p className="neo-heading text-xs uppercase tracking-wider text-[var(--color-ink-muted)] flex items-center gap-1.5 mb-3">
        <List size={14} aria-hidden="true" /> {t('api.toc' as never)}
      </p>
      <ul className="space-y-1">
        {API_SECTIONS.map((s) => (
          <li key={s.id}>
            <button
              type="button"
              data-id={s.id}
              aria-current={active === s.id ? 'location' : undefined}
              onClick={() => go(s.id)}
              className={`w-full text-left text-[13px] min-h-[40px] px-2.5 py-2 rounded-lg border-l-[3px] transition-colors ${
                active === s.id
                  ? 'border-l-[var(--color-on-accent)] bg-[var(--color-neo-yellow)] font-bold text-[var(--color-on-accent)]'
                  : 'border-l-transparent font-medium text-[var(--color-ink-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-cream)]'
              }`}
            >
              {t(s.key as never)}
            </button>
          </li>
        ))}
      </ul>
    </nav>
  );
}
