import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useLocation } from 'react-router-dom';
import { loginSchema, type LoginInput } from '@/lib/schemas';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Eye, EyeOff, Lock, AlertCircle } from 'lucide-react';
import t from '@/i18n/en';
import { ApiError } from '@/lib/api-client';

export default function Login() {
  const { login } = useAuth();
  const location = useLocation();
  const [showPin, setShowPin] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const isExpired = (location.state as { expired?: boolean } | null)?.expired;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      user_id: '',
      pin: '',
    },
  });

  const onSubmit = async (data: LoginInput) => {
    setServerError(null);
    try {
      await login(data.user_id, data.pin);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 423) {
          setServerError(t.loginLocked);
        } else {
          setServerError(err.message || t.loginError);
        }
      } else {
        setServerError(t.loginError);
      }
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center p-4 bg-surface sm:p-6">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-600 text-white shadow-md">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            {t.appName}
          </h1>
          <p className="text-sm text-on-surface-muted">
            {t.loginTitle}
          </p>
        </div>

        {isExpired && (
          <div
            className="flex items-center gap-2 rounded-xl bg-status-expiring-bg p-3 text-sm font-medium text-status-expiring"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{t.sessionExpired}</span>
          </div>
        )}

        {serverError && (
          <div
            className="flex items-center gap-2 rounded-xl bg-status-expired-bg p-3 text-sm font-medium text-status-expired"
            role="alert"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label={t.loginUserId}
            placeholder="e.g. owner or staff1"
            autoComplete="username"
            autoCapitalize="none"
            error={errors.user_id?.message}
            {...register('user_id')}
          />

          <div className="relative">
            <Input
              label={t.loginPin}
              type={showPin ? 'text' : 'password'}
              inputMode="numeric"
              placeholder="••••••"
              autoComplete="current-password"
              error={errors.pin?.message}
              {...register('pin')}
            />
            <button
              type="button"
              onClick={() => setShowPin(!showPin)}
              className="absolute right-3 top-[38px] text-on-surface-muted hover:text-on-surface min-h-touch min-w-touch flex items-center justify-center"
              aria-label={showPin ? 'Hide PIN' : 'Show PIN'}
            >
              {showPin ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </button>
          </div>

          <Button
            type="submit"
            className="w-full mt-2"
            loading={isSubmitting}
            disabled={isSubmitting}
          >
            {t.loginSubmit}
          </Button>
        </form>

        <div className="text-center text-xs text-on-surface-muted">
          Demo: <span className="font-mono">owner / 123456</span> or <span className="font-mono">staff1 / 1234</span>
        </div>
      </div>
    </div>
  );
}
