'use client';

import { useState } from 'react';
import { Copy, CheckCircle2 } from 'lucide-react';
import { useToast } from './Toast';
import { useLang } from '@/lib/i18n';

interface CodeBlockProps {
  code: string;
  label?: string;
}

export default function CodeBlock({ code, label = 'bash' }: CodeBlockProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();
  const { t } = useLang();

  const copy = () => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    toast(t('api.copied'), 'success');
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="neo-code">
      <div className="neo-code-head">
        <span className="neo-code-label">{label}</span>
        <button type="button" onClick={copy} className="neo-code-copy">
          {copied ? <CheckCircle2 size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
          <span>{copied ? t('api.copied') : t('api.copy')}</span>
        </button>
      </div>
      <pre className="neo-code-body">
        <code>{code}</code>
      </pre>
    </div>
  );
}
