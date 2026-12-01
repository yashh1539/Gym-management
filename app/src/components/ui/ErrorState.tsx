import t from '@/i18n/en';
import { Button } from './Button';
import { AlertTriangle } from 'lucide-react';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12 px-4 text-center">
      <AlertTriangle className="h-10 w-10 text-status-expiring" aria-hidden="true" />
      <div>
        <p className="text-base font-medium text-on-surface">{t.error}</p>
        {message && <p className="mt-1 text-sm text-on-surface-muted">{message}</p>}
      </div>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          {t.retry}
        </Button>
      )}
    </div>
  );
}
