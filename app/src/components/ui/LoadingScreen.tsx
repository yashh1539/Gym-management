import t from '@/i18n/en';

export function LoadingScreen() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-surface">
      <div className="flex flex-col items-center gap-3">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary-200 border-t-primary-600" role="status">
          <span className="sr-only">{t.loading}</span>
        </div>
        <p className="text-sm text-on-surface-muted">{t.loading}</p>
      </div>
    </div>
  );
}
