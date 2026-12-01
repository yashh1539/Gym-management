import { useState, useEffect } from 'react';
import { WifiOff } from 'lucide-react';
import t from '@/i18n/en';

export function OfflineBanner() {
  const [isOffline, setIsOffline] = useState(!navigator.onLine);

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 flex items-center justify-center gap-2 bg-status-expiring px-4 py-2 text-sm font-medium text-white"
      style={{ paddingTop: 'calc(env(safe-area-inset-top) + 0.5rem)' }}
      role="alert"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      {t.offline}
    </div>
  );
}
