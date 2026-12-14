'use client';

import Link from 'next/link';
import { Code2, Moon, Sun } from 'lucide-react';
import { useLang } from '@/lib/i18n';
import { useTheme } from '@/lib/theme';

export default function Navbar() {
  const { lang, setLang, t } = useLang();
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[200] neo-btn neo-btn-sm neo-btn-yellow"
      >
        {t('nav.skip')}
      </a>

      <header className="neo-nav">
        <nav
          aria-label="Main navigation"
          className="neo-container flex items-center justify-between min-h-[72px] py-2 gap-2.5"
        >
          <Link href="/" className="shrink-0 no-underline inline-flex items-center min-h-[44px]">
            <span className="neo-heading text-2xl text-[var(--color-ink)] flex items-center gap-1">
              File
              <em className="not-italic bg-[var(--color-neo-pink)] text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-[10px] px-2 py-[2px] shadow-[2px_2px_0_var(--color-ink)] inline-block rotate-[-3deg]">
                Bin
              </em>
            </span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              aria-pressed={isDark}
              aria-label={isDark ? t('nav.theme_to_light') : t('nav.theme_to_dark')}
              className="neo-btn neo-btn-sm !p-0 w-11 h-11"
            >
              {isDark ? <Sun size={16} aria-hidden="true" /> : <Moon size={16} aria-hidden="true" />}
            </button>

            <div
              role="group"
              aria-label={t('nav.lang_group')}
              className="flex border-[2.5px] border-[var(--color-ink)] rounded-[10px] overflow-hidden shadow-[2px_2px_0_var(--color-ink)]"
            >
              <button
                type="button"
                onClick={() => setLang('id')}
                aria-pressed={lang === 'id'}
                className={`min-h-[44px] min-w-[44px] px-3 text-xs font-bold transition-colors ${
                  lang === 'id'
                    ? 'bg-[var(--color-neo-yellow)] text-[var(--color-on-accent)]'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]'
                }`}
              >
                ID
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                aria-pressed={lang === 'en'}
                className={`min-h-[44px] min-w-[44px] px-3 text-xs font-bold border-l-[2px] border-[var(--color-ink)] transition-colors ${
                  lang === 'en'
                    ? 'bg-[var(--color-neo-yellow)] text-[var(--color-on-accent)]'
                    : 'bg-[var(--color-surface)] text-[var(--color-ink-muted)] hover:bg-[var(--color-cream)] hover:text-[var(--color-ink)]'
                }`}
              >
                EN
              </button>
            </div>

            <a
              href="https://github.com/arilaprilio/filebin"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t('nav.github')}
              className="neo-btn neo-btn-sm neo-btn-green no-underline"
            >
              <Code2 size={15} aria-hidden="true" />
              <span className="hidden sm:inline">GitHub</span>
            </a>
          </div>
        </nav>
      </header>
    </>
  );
}
