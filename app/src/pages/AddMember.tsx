import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { createMemberSchema, type CreateMemberInput } from '@/lib/schemas';
import { useCreateMember } from '@/hooks/useMembers';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useToast } from '@/components/ui/Toast';
import { ArrowLeft, AlertCircle, CheckCircle2 } from 'lucide-react';
import { todayIST, PLAN_OPTIONS, type PlanType } from '@/lib/date-utils';
import { ApiError } from '@/lib/api-client';
import t from '@/i18n/en';

const DEFAULT_PLAN_FEES: Record<PlanType, number> = {
  Monthly: 1200,
  Quarterly: 3000,
  'Half-yearly': 5500,
  Yearly: 10000,
};

interface DuplicateErrorState {
  existingName: string;
  existingId?: string;
  payload: CreateMemberInput;
}

export default function AddMember() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const createMemberMutation = useCreateMember();
  const [duplicateModal, setDuplicateModal] = useState<DuplicateErrorState | null>(null);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CreateMemberInput>({
    resolver: zodResolver(createMemberSchema),
    defaultValues: {
      name: '',
      phone: '',
      plan: 'Monthly',
      fee: DEFAULT_PLAN_FEES['Monthly'],
      start_date: todayIST(),
      paid_now: true,
      payment_mode: 'Cash',
      consent_whatsapp: false,
    },
  });

  const selectedPlan = watch('plan');
  const paidNow = watch('paid_now');

  // Auto-fill fee when plan changes (if fee hasn't been heavily customized)
  useEffect(() => {
    if (selectedPlan && DEFAULT_PLAN_FEES[selectedPlan]) {
      setValue('fee', DEFAULT_PLAN_FEES[selectedPlan]);
    }
  }, [selectedPlan, setValue]);

  const executeCreate = async (data: CreateMemberInput, allowShared = false) => {
    const payload = { ...data, allow_shared_phone: allowShared };
    try {
      const res = await createMemberMutation.mutateAsync(payload);
      showToast(t.memberCreated, 'success');
      navigate(`/members/${res.member_id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        const existingName = err.fields?.existing_name || 'an existing member';
        const existingId = err.fields?.existing_member_id;
        setDuplicateModal({
          existingName,
          existingId,
          payload,
        });
      } else {
        showToast(err instanceof Error ? err.message : t.error, 'error');
      }
    }
  };

  const onSubmit = (data: CreateMemberInput) => {
    executeCreate(data, false);
  };

  return (
    <div className="p-4 sm:p-6 max-w-xl mx-auto space-y-6 pb-28">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/members')}
          icon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
        <h1 className="text-xl font-bold tracking-tight text-on-surface">
          {t.membersAdd}
        </h1>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        {/* Full Name */}
        <Input
          label={t.memberName}
          placeholder="e.g. Rohit Kumar"
          autoFocus
          error={errors.name?.message}
          {...register('name')}
        />

        {/* Phone */}
        <Input
          label={t.memberPhoneOptional}
          type="tel"
          inputMode="tel"
          placeholder="e.g. 9876543210"
          hint="Indian 10-digit mobile number"
          error={errors.phone?.message}
          {...register('phone')}
        />

        {/* Plan Segmented Control */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-on-surface">
            {t.memberPlan}
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PLAN_OPTIONS.map((plan) => (
              <button
                key={plan}
                type="button"
                onClick={() => setValue('plan', plan)}
                className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-colors min-h-touch touch-manipulation text-center ${
                  selectedPlan === plan
                    ? 'border-primary-600 bg-primary-50 text-primary-700 dark:bg-primary-950 dark:text-primary-300 font-bold'
                    : 'border-border bg-surface text-on-surface hover:bg-surface-raised'
                }`}
              >
                {plan}
              </button>
            ))}
          </div>
        </div>

        {/* Fee (Rupees) */}
        <Input
          label={t.memberFee}
          type="number"
          inputMode="numeric"
          placeholder="1200"
          error={errors.fee?.message}
          {...register('fee', { valueAsNumber: true })}
        />

        {/* Start Date */}
        <Input
          label={t.memberStartDate}
          type="date"
          error={errors.start_date?.message}
          {...register('start_date')}
        />

        {/* Paid Now Toggle */}
        <div className="rounded-2xl border border-border bg-surface-raised p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-semibold text-on-surface">
                {t.memberPaidNow}
              </p>
              <p className="text-xs text-on-surface-muted">
                Record initial payment immediately
              </p>
            </div>
            <input
              type="checkbox"
              id="paid_now"
              className="h-5 w-5 rounded text-primary-600 focus:ring-primary-500 cursor-pointer min-h-touch min-w-touch"
              {...register('paid_now')}
            />
          </div>

          {paidNow && (
            <div className="pt-2 border-t border-border space-y-1.5">
              <label className="block text-xs font-medium text-on-surface-muted">
                {t.memberPaymentMode}
              </label>
              <div className="flex gap-2">
                {(['Cash', 'UPI'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setValue('payment_mode', mode)}
                    className={`flex-1 py-2 rounded-xl border text-sm font-medium min-h-touch touch-manipulation ${
                      watch('payment_mode') === mode
                        ? 'border-primary-600 bg-primary-600 text-white font-semibold'
                        : 'border-border bg-surface text-on-surface'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* WhatsApp Consent Checkbox */}
        <div className="flex items-start gap-3 rounded-2xl border border-border bg-surface-raised p-4">
          <input
            type="checkbox"
            id="consent_whatsapp"
            className="mt-1 h-5 w-5 rounded text-primary-600 focus:ring-primary-500 cursor-pointer min-h-touch min-w-touch shrink-0"
            {...register('consent_whatsapp')}
          />
          <label
            htmlFor="consent_whatsapp"
            className="text-xs sm:text-sm text-on-surface cursor-pointer select-none leading-relaxed"
          >
            {t.memberConsent}
          </label>
        </div>

        {/* Sticky Submit Bar */}
        <div
          className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur border-t border-border p-4 max-w-xl mx-auto"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
        >
          <Button
            type="submit"
            className="w-full text-base font-semibold py-3 shadow-md"
            loading={isSubmitting || createMemberMutation.isPending}
          >
            {t.memberSave}
          </Button>
        </div>
      </form>

      {/* Duplicate Phone Modal */}
      {duplicateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-2xl space-y-4 border border-border">
            <div className="flex items-center gap-3 text-status-expiring">
              <AlertCircle className="h-6 w-6 shrink-0" />
              <h2 className="text-lg font-bold text-on-surface">
                {t.duplicatePhoneTitle}
              </h2>
            </div>

            <p className="text-sm text-on-surface-muted">
              {t.duplicatePhoneMessage(duplicateModal.existingName)}
            </p>

            <div className="space-y-2 pt-2">
              {duplicateModal.existingId && (
                <Button
                  variant="primary"
                  className="w-full"
                  onClick={() => {
                    navigate(`/members/${duplicateModal.existingId}`);
                  }}
                >
                  {t.duplicatePhoneOpen}
                </Button>
              )}

              <Button
                variant="secondary"
                className="w-full"
                onClick={() => {
                  const payload = duplicateModal.payload;
                  setDuplicateModal(null);
                  executeCreate(payload, true);
                }}
              >
                {t.duplicatePhoneDifferent}
              </Button>

              <Button
                variant="ghost"
                className="w-full"
                onClick={() => setDuplicateModal(null)}
              >
                {t.cancel}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
