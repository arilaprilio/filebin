'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Loader2, CheckCircle2, Archive } from 'lucide-react';

interface ZipProgressProps {
  visible: boolean;
  text: string;
  done: boolean;
}

export default function ZipProgress({ visible, text, done }: ZipProgressProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 12 }}
          transition={{ duration: 0.16 }}
        >
          <div className="neo-card-static p-4 min-w-[260px] max-w-[320px]">
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 text-[var(--color-on-accent)] border-[2.5px] border-[var(--color-ink)] rounded-xl flex items-center justify-center shadow-[2px_2px_0_var(--color-ink)] shrink-0 ${done ? 'bg-[var(--color-neo-green)]' : 'bg-[var(--color-neo-blue)]'}`}>
                {done ? <CheckCircle2 size={20} aria-hidden="true" /> : <Loader2 size={20} aria-hidden="true" className="animate-spin" />}
              </div>
              <div className="min-w-0">
                <p className="font-bold text-sm flex items-center gap-1.5">
                  <Archive size={14} aria-hidden="true" /> ZIP Download
                </p>
                <p className="text-xs text-[var(--color-ink-muted)] truncate mt-0.5">{text}</p>
              </div>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
