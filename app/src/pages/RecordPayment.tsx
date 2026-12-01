import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { recordPaymentSchema, type RecordPaymentInput } from '@/lib/schemas';
import { useMember } from '@/hooks/useMembers';
import { useRecordPayment } from '@/hooks/usePayments';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  ArrowLeft,
  CheckCircle2,
  Calendar,
  CreditCard,
  MessageCircle,
  IndianRupee,
  ShieldCheck,
} from 'lucide-react';
import {
  addMonths,
  formatDate,
  formatRupees,
  todayIST,
  uuid,
  formatPhone,
} from '@/lib/date-utils';
import t from '@/i18n/en';

interface PaymentSuccessReceipt {
  receipt_no: string;
  member_id: string;
  amount: number;
  mode: string;
  expiry_date: string;
  duplicate?: boolean;
}

export default function RecordPayment() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const memberQuery = useMember(id || '');
  const recordPaymentMutation = useRecordPayment();

  // Generate idempotent payment_ref once per form session
  const [paymentRef] = useState<string>(() => `manual-${uuid()}`);
  const [receipt, setReceipt] = useState<PaymentSuccessReceipt | null>(null);

  const member = memberQuery.data;
  const today = todayIST();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RecordPaymentInput>({
    resolver: zodResolver(recordPaymentSchema),
    defaultValues: {
      member_id: id || '',
      amount: member?.fee || 1200,
      mode: 'Cash',
      payment_ref: paymentRef,
    },
  });

  const selectedMode = watch('mode');
  const enteredAmount = watch('amount');

  // Compute projected expiry date
  const projectedExpiry = useMemo(() => {
    if (!member) return '';
    const isFirstPayment = !member.last_payment_date;
    if (isFirstPayment) {
      // First payment does not extend expiry (was set at creation)
      return member.expiry_date;
    }
    const base = member.expiry_date >= today ? member.expiry_date : today;
    return addMonths(base, member.plan_months);
  }, [member, today]);

  const onSubmit = async (data: RecordPaymentInput) => {
    try {
      const res = await recordPaymentMutation.mutateAsync({
        ...data,
        payment_ref: paymentRef,
      });

      setReceipt({
        receipt_no: res.receipt_no,
        member_id: res.member_id,
        amount: data.amount,
        mode: data.mode,
        expiry_date: res.expiry_date,
        duplicate: res.duplicate,
      });

      showToast(t.paymentSuccess, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : t.error, 'error');
    }
  };

  if (memberQuery.isLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-lg mx-auto space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton lines={4} />
      </div>
    );
  }

  if (!member) {
    return (
      <div className="p-4 sm:p-6 max-w-lg mx-auto">
        <p className="text-on-surface-muted">Member not found.</p>
      </div>
    );
  }

  // Success Receipt View
  if (receipt) {
    const rawPhone = member.phone?.replace(/\D/g, '') || '';
    const shareMessage = encodeURIComponent(
      `Hi ${member.name}, thank you for your payment of ${formatRupees(
        receipt.amount
      )} via ${receipt.mode}. Receipt #${receipt.receipt_no}. Your membership is valid until ${formatDate(
        receipt.expiry_date
      )}. - Gym Manager`
    );
    const waShareUrl = rawPhone
      ? `https://wa.me/${rawPhone}?text=${shareMessage}`
      : `https://wa.me/?text=${shareMessage}`;

    return (
      <div className="p-4 sm:p-6 max-w-lg mx-auto space-y-6">
        <div className="text-center space-y-3 pt-4">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-status-active-bg text-status-active">
            <CheckCircle2 className="h-10 w-10" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            {t.paymentSuccess}
          </h1>
          {receipt.duplicate && (
            <p className="text-xs text-status-expiring font-medium bg-status-expiring-bg px-3 py-1 rounded-full inline-block">
              Notice: This was a duplicate submission. No double-extension applied.
            </p>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-3 text-sm">
          <div className="flex justify-between py-1 border-b border-border">
            <span className="text-on-surface-muted">Member</span>
            <span className="font-semibold text-on-surface">{member.name}</span>
          </div>
          <div className="flex justify-between py-1 border-b border-border">
            <span className="text-on-surface-muted">Receipt No</span>
            <span className="font-mono font-medium text-on-surface">
              {receipt.receipt_no}
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-border">
            <span className="text-on-surface-muted">Amount Paid</span>
            <span className="font-bold text-base text-primary-600 dark:text-primary-400">
              {formatRupees(receipt.amount)} ({receipt.mode})
            </span>
          </div>
          <div className="flex justify-between py-1 border-b border-border">
            <span className="text-on-surface-muted">New Expiry Date</span>
            <span className="font-bold text-on-surface">
              {formatDate(receipt.expiry_date)}
            </span>
          </div>
          <div className="flex justify-between py-1">
            <span className="text-on-surface-muted">Payment Ref</span>
            <span className="font-mono text-xs text-on-surface-muted truncate max-w-[180px]">
              {paymentRef}
            </span>
          </div>
        </div>

        <div className="space-y-3">
          <a
            href={waShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-xl bg-status-active text-white p-3.5 text-base font-semibold shadow-md min-h-touch touch-manipulation hover:opacity-95"
          >
            <MessageCircle className="h-5 w-5" />
            <span>{t.paymentShareWhatsApp}</span>
          </a>

          <Button
            variant="secondary"
            className="w-full"
            onClick={() => navigate(`/members/${member.member_id}`)}
          >
            Back to Member Profile
          </Button>
        </div>
      </div>
    );
  }

  // Payment Form View
  return (
    <div className="p-4 sm:p-6 max-w-lg mx-auto space-y-6 pb-28">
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
            {t.profileRecordPayment}
          </h1>
          <p className="text-xs text-on-surface-muted">
            {member.name} ({member.member_id})
          </p>
        </div>
      </div>

      {/* Current Membership Snapshot */}
      <div className="rounded-2xl border border-border bg-surface-raised p-4 text-xs space-y-1.5">
        <div className="flex justify-between">
          <span className="text-on-surface-muted">Current Plan:</span>
          <span className="font-semibold text-on-surface">
            {member.plan} ({member.plan_months} months)
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-muted">Current Expiry:</span>
          <span className="font-medium text-on-surface">
            {formatDate(member.expiry_date)}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-on-surface-muted">Payment Status:</span>
          <span className="font-semibold text-primary-600 dark:text-primary-400">
            {member.payment_status}
          </span>
        </div>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
        <Input
          label={t.paymentAmount}
          type="number"
          inputMode="numeric"
          defaultValue={member.fee}
          error={errors.amount?.message}
          {...register('amount', { valueAsNumber: true })}
        />

        {/* Mode Segmented Control */}
        <div className="space-y-1.5">
          <label className="block text-sm font-medium text-on-surface">
            {t.paymentMode}
          </label>
          <div className="flex gap-3">
            {(['Cash', 'UPI'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setValue('mode', mode)}
                className={`flex-1 py-3 rounded-xl border text-base font-semibold min-h-touch touch-manipulation transition-colors ${
                  selectedMode === mode
                    ? 'border-primary-600 bg-primary-600 text-white shadow-sm'
                    : 'border-border bg-surface text-on-surface hover:bg-surface-raised'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Real-time Calculation Summary Box */}
        <div className="rounded-2xl border border-primary-200 dark:border-primary-800 bg-primary-50/60 dark:bg-primary-950/30 p-4 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-700 dark:text-primary-300">
            Payment Projection
          </p>
          <div className="flex items-center justify-between">
            <span className="text-sm text-on-surface font-medium">New Expiry Date:</span>
            <span className="text-base font-bold text-primary-700 dark:text-primary-300">
              {formatDate(projectedExpiry)}
            </span>
          </div>
          <p className="text-xs text-on-surface-muted">
            {!member.last_payment_date
              ? 'First payment records initial cycle without extending expiry.'
              : member.expiry_date < today
              ? 'Expired member renewal starts from today.'
              : `Adds ${member.plan_months} month(s) from current expiry.`}
          </p>
        </div>

        {/* Sticky Submit Bar */}
        <div
          className="fixed bottom-0 left-0 right-0 z-40 bg-surface/95 backdrop-blur border-t border-border p-4 max-w-lg mx-auto"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom) + 1rem)' }}
        >
          <Button
            type="submit"
            className="w-full text-base font-semibold py-3 shadow-md"
            loading={isSubmitting || recordPaymentMutation.isPending}
          >
            {t.paymentConfirm} ({formatRupees(enteredAmount || member.fee)})
          </Button>
        </div>
      </form>
    </div>
  );
}
