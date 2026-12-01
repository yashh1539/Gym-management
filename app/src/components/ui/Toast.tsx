import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from 'react';
import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { config } from '@/config';

interface Toast {
  id: string;
  message: string;
  type: 'success' | 'error' | 'info';
}

interface ToastContextType {
  showToast: (message: string, type?: Toast['type']) => void;
}

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: Toast['type'] = 'success') => {
    const id = crypto.randomUUID();
    setToasts((prev) => [...prev, { id, message, type }]);
  }, []);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 flex-col gap-2 w-[calc(100%-2rem)] max-w-sm"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        aria-live="polite"
        role="status"
      >
        {toasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={removeToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), config.toastDurationMs);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      className={clsx(
        'flex items-center gap-3 rounded-xl px-4 py-3 shadow-lg text-sm font-medium',
        'animate-[slideUp_0.2s_ease-out]',
        {
          'bg-status-active-bg text-status-active': toast.type === 'success',
          'bg-status-expired-bg text-status-expired': toast.type === 'error',
          'bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-200': toast.type === 'info',
        },
      )}
      role="alert"
    >
      <span className="flex-1">{toast.message}</span>
      <button
        onClick={() => onDismiss(toast.id)}
        className="shrink-0 min-h-touch min-w-touch flex items-center justify-center -mr-2"
        aria-label="Dismiss"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}

export function useToast(): ToastContextType {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
