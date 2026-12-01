import { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { updateMemberSchema, type UpdateMemberInput } from '@/lib/schemas';
import { useMember, useUpdateMember } from '@/hooks/useMembers';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft, AlertTriangle } from 'lucide-react';
import { PLAN_OPTIONS } from '@/lib/date-utils';
import t from '@/i18n/en';

export default function EditMember() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const isOwner = user?.role === 'owner';
  const memberQuery = useMember(id || '');
  const updateMemberMutation = useUpdateMember();

  const member = memberQuery.data;

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<UpdateMemberInput>({
    resolver: zodResolver(updateMemberSchema),
    defaultValues: {
      member_id: id || '',
      patch: {},
    },
  });

  const selectedPlan = watch('patch.plan');

  useEffect(() => {
    if (member) {
      setValue('member_id', member.member_id);
      setValue('patch.name', member.name);
      setValue('patch.phone', member.phone || '');
      setValue('patch.plan', member.plan as any);
      setValue('patch.fee', member.fee);
      if (isOwner) {
        setValue('patch.expiry_date', member.expiry_date);
        setValue('patch.payment_status', member.payment_status);
      }
    }
  }, [member, setValue, isOwner]);

  const onSubmit = async (data: UpdateMemberInput) => {
    try {
      await updateMemberMutation.mutateAsync(data);
      showToast(t.memberUpdated, 'success');
      navigate(`/members/${id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.error, 'error');
    }
  };

  if (memberQuery.isLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-xl mx-auto space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton lines={4} />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="p-4 sm:p-6 max-w-xl mx-auto">
        <p className="text-on-surface-muted">Member not found.</p>
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-xl mx-auto space-y-6 pb-28">
      {/* Top Bar */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate(`/members/${id}`)}
          icon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-on-surface">
            {t.profileEdit} Member
          </h1>
          <p className="text-xs font-mono text-on-surface-muted">
            {member.member_id}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Input
          label={t.memberName}
          error={errors.patch?.name?.message}
          {...register('patch.name')}
        />

        <Input
          label={t.memberPhoneOptional}
          type="tel"
          inputMode="tel"
          hint="Leave blank to clear phone number"
          error={errors.patch?.phone?.message}
          {...register('patch.phone')}
        />

        {/* Plan Selection */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-on-surface">
            {t.memberPlan}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PLAN_OPTIONS.map((plan) => (
              <button
                key={plan}
                type="button"
                onClick={() => setValue('patch.plan', plan)}
                className={`py-2 px-3 rounded-xl border text-sm font-medium min-h-touch touch-manipulation ${
                  selectedPlan === plan
                    ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-bold'
                    : 'border-border bg-surface text-on-surface'
                }`}
              >
                {plan}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-status-expiring mt-1">
            <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
            <span>Note: Plan change affects the next renewal only, not current expiry.</span>
          </div>
        </div>

        <Input
          label={t.memberFee}
          type="number"
          inputMode="numeric"
          error={errors.patch?.fee?.message}
          {...register('patch.fee', { valueAsNumber: true })}
        />

        {/* Owner-only fields */}
        {isOwner && (
          <div className="rounded-2xl border border-primary-200 dark:border-primary-800 bg-primary-50/50 dark:bg-primary-950/20 p-4 space-y-4 mt-4">
            <p className="text-xs font-bold uppercase tracking-wider text-primary-700 dark:text-primary-300">
              Owner Controls
            </p>

            <Input
              label="Expiry Date"
              type="date"
              error={errors.patch?.expiry_date?.message}
              {...register('patch.expiry_date')}
            />

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-on-surface">
                Payment Status
              </label>
              <div className="flex gap-2">
                {(['Paid', 'Pending'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setValue('patch.payment_status', st)}
                    className={`flex-1 py-2 rounded-xl border text-sm font-medium min-h-touch touch-manipulation ${
                      watch('patch.payment_status') === st
                        ? 'border-primary-600 bg-primary-600 text-white font-bold'
                        : 'border-border bg-surface text-on-surface'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Sticky Submit Bar */}
        <div
          className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur border-t border-border p-4 max-w-xl mx-auto"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
        >
          <Button
            type="submit"
            className="w-full text-base font-semibold py-3 shadow-md"
            loading={isSubmitting || updateMemberMutation.isPending}
          >
            {t.save} Changes
          </Button>
        </div>
      </form>
    </div>
  );
}
