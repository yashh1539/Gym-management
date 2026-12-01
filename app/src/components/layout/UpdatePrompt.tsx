import { useState, useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import t from '@/i18n/en';
import { Button } from '@/components/ui/Button';

export function UpdatePrompt() {
  const {
    needRefresh: [needRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_swUrl?: string, r?: ServiceWorkerRegistration) {
      if (r) {
        setInterval(() => r.update(), 60 * 60 * 1000);
      }
    },
  });

  const [dismissed, setDismissed] = useState(false);

  // Reset dismissed state when a new update appears
  useEffect(() => {
    if (needRefresh) setDismissed(false);
  }, [needRefresh]);

  if (!needRefresh || dismissed) return null;

  return (
    <div
      className="fixed top-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-3 rounded-xl bg-primary-600 px-4 py-3 text-white shadow-lg w-[calc(100%-2rem)] max-w-sm"
      style={{ marginTop: 'env(safe-area-inset-top)' }}
      role="alert"
    >
      <span className="flex-1 text-sm font-medium">{t.newVersionAvailable}</span>
      <Button
        variant="secondary"
        size="sm"
        onClick={() => updateServiceWorker(true)}
        className="!bg-white !text-primary-700 hover:!bg-primary-50"
      >
        {t.refresh}
      </Button>
      <button
        onClick={() => setDismissed(true)}
        className="text-primary-200 hover:text-white min-h-touch min-w-touch flex items-center justify-center"
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  );
}
