'use client';

import CodeBlock from '@/components/CodeBlock';
import { useLang } from '@/lib/i18n';

interface CodeSection {
  label: string;
  code: string;
}

interface EndpointProps {
  id: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE';
  path: string;
  titleKey: string;
  descKey: string;
  color: string;
  sections: CodeSection[];
  note?: string;
}

export default function Endpoint({
  id, method, path, titleKey, descKey, color, sections, note,
}: EndpointProps) {
  const { t } = useLang();
  const methodClass = `neo-method neo-method-${method.toLowerCase()}`;
  const isSurface = !color;

  return (
    <section id={id} className={`neo-card-static ${color} scroll-mt-[132px]`}>
      <h2 className="neo-heading text-xl mb-3">{t(titleKey as never)}</h2>

      <div className="flex items-center gap-2.5 flex-wrap mb-3">
        <span className={methodClass}>{method}</span>
        <span className="neo-path">{path}</span>
      </div>

      <p className={`text-[15px] leading-relaxed mb-4 ${isSurface ? 'text-[var(--color-ink-muted)]' : 'text-[var(--color-on-accent-soft)]'}`}>
        {t(descKey as never)}
      </p>

      {note && (
        <div className="border-[2px] border-[var(--color-on-accent)] rounded-xl bg-[var(--color-surface)] px-4 py-3 mb-4 text-sm font-medium text-[var(--color-ink)]">
          {note}
        </div>
      )}

      <div className="space-y-3">
        {sections.map((s) => (
          <div key={s.label}>
            <p className={`text-xs font-bold uppercase tracking-wider mb-1.5 ${isSurface ? 'text-[var(--color-ink-muted)]' : 'text-[var(--color-on-accent-soft)]'}`}>
              {s.label}
            </p>
            <CodeBlock code={s.code} label={s.label} />
          </div>
        ))}
      </div>
    </section>
  );
}
