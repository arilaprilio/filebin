'use client';

import { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { CheckCircle2, AlertCircle, Info } from 'lucide-react';

interface Toast {
  id: number;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastContextType {
  toast: (message: string, type?: 'success' | 'error' | 'info') => void;
}

const ToastContext = createContext<ToastContextType>({ toast: () => {} });

let toastId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const addToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = ++toastId;
    setToasts(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts(prev => prev.filter(t => t.id !== id));
    }, 3000);
  }, []);

  const icon = (type: Toast['type']) => {
    switch (type) {
      case 'success': return <CheckCircle2 size={18} aria-hidden="true" className="text-[var(--color-on-accent)] shrink-0" />;
      case 'error': return <AlertCircle size={18} aria-hidden="true" className="text-[var(--color-on-accent)] shrink-0" />;
      case 'info': return <Info size={18} aria-hidden="true" className="text-[var(--color-on-accent)] shrink-0" />;
    }
  };

  const bg = (type: Toast['type']) => {
    switch (type) {
      case 'success': return 'bg-[var(--color-neo-green)]';
      case 'error': return 'bg-[var(--color-neo-pink)]';
      case 'info': return 'bg-[var(--color-neo-blue)]';
    }
  };

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}
      <div
        role="status"
        aria-live="polite"
        aria-atomic="true"
        className="fixed bottom-5 right-5 z-[9999] flex flex-col gap-2 pointer-events-none"
      >
        <AnimatePresence>
          {toasts.map(t => (
            <motion.div
              key={t.id}
              className={`${bg(t.type)} border-[2.5px] border-[var(--color-ink)] rounded-xl shadow-[4px_4px_0_var(--color-ink)] px-4 py-3 flex items-center gap-3 pointer-events-auto min-w-[200px] max-w-[340px]`}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 40 }}
              transition={{ duration: 0.16 }}
            >
              {icon(t.type)}
              <span className="font-bold text-sm text-[var(--color-on-accent)]">{t.message}</span>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}
