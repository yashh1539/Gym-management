import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useMember } from '@/hooks/useMembers';
import { useAuth } from '@/hooks/useAuth';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import {
  ArrowLeft,
  Phone,
  MessageCircle,
  CreditCard,
  Edit,
  Trash2,
  Calendar,
  IndianRupee,
  CheckCircle,
  XCircle,
  Clock,
  ShieldCheck,
  ShieldAlert,
} from 'lucide-react';
import {
  formatPhone,
  formatDate,
  formatRupees,
  daysDiff,
  todayIST,
} from '@/lib/date-utils';
import t from '@/i18n/en';

export default function MemberProfile() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const isOwner = user?.role === 'owner';
  const memberQuery = useMember(id || '');

  // Payment history query
  const paymentsQuery = useQuery({
    queryKey: ['member-payments', id],
    queryFn: ({ signal }) => (id ? api.getMemberPayments(id, signal) : Promise.resolve([])),
    enabled: !!id,
  });

  // Consent mutation
  const consentMutation = useMutation({
    mutationFn: (consent: boolean) => api.updateConsent(id!, consent),
    onSuccess: (_, consent) => {
      showToast(consent ? 'Consent granted' : 'Consent withdrawn', 'info');
      queryClient.invalidateQueries({ queryKey: ['members'] });
    },
    onError: () => {
      showToast('Failed to update consent status', 'error');
    },
  });

  const member = memberQuery.data;
  const today = todayIST();

  if (memberQuery.isLoading) {
    return (
      <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-4">
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (memberQuery.isError || !member) {
    return (
      <div className="p-4 sm:p-6 max-w-2xl mx-auto">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/members')}
          icon={<ArrowLeft className="h-4 w-4" />}
          className="mb-4"
        >
          Back
        </Button>
        <ErrorState
          message="Member profile could not be found."
          onRetry={() => memberQuery.refetch()}
        />
      </div>
    );
  }

  const daysRemaining = daysDiff(today, member.expiry_date);
  const rawPhone = member.phone?.replace(/\D/g, '') || '';
  const waUrl = rawPhone ? `https://wa.me/${rawPhone}` : '';

  return (
    <div className="p-4 sm:p-6 max-w-2xl mx-auto space-y-6 pb-24">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/members')}
          icon={<ArrowLeft className="h-4 w-4" />}
        >
          Back
        </Button>
        <span className="font-mono text-xs text-on-surface-muted bg-surface-raised px-2.5 py-1 rounded-md border border-border">
          {member.member_id}
        </span>
      </div>

      {/* Header Info */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-on-surface">
              {member.name}
            </h1>
            <p className="text-sm font-mono text-on-surface-muted mt-0.5">
              {member.phone ? formatPhone(member.phone) : 'No phone number'}
            </p>
          </div>
          <div className="self-start sm:self-auto">
            <Badge status={member.status} />
          </div>
        </div>

        {/* Quick Contact Actions */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-border">
          {member.phone ? (
            <>
              <a
                href={`tel:${member.phone}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-surface-overlay hover:bg-surface-raised p-2.5 text-sm font-medium text-on-surface border border-border min-h-touch min-w-touch touch-manipulation transition-colors"
              >
                <Phone className="h-4 w-4 text-primary-600" />
                <span>{t.profileCall}</span>
              </a>
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl bg-surface-overlay hover:bg-surface-raised p-2.5 text-sm font-medium text-on-surface border border-border min-h-touch min-w-touch touch-manipulation transition-colors"
              >
                <MessageCircle className="h-4 w-4 text-status-active" />
                <span>{t.profileWhatsApp}</span>
              </a>
            </>
          ) : (
            <div className="col-span-2 text-xs text-on-surface-muted italic text-center py-2">
              No phone added for calling/WhatsApp
            </div>
          )}

          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/members/${member.member_id}/edit`)}
            icon={<Edit className="h-4 w-4" />}
          >
            {t.profileEdit}
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(`/members/${member.member_id}/payment`)}
            icon={<CreditCard className="h-4 w-4" />}
          >
            Pay
          </Button>
        </div>
      </div>

      {/* Membership Details */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
          Plan & Membership
        </h2>

        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-on-surface-muted">Plan Duration</p>
            <p className="font-semibold text-on-surface mt-0.5">
              {member.plan} ({member.plan_months}m)
            </p>
          </div>

          <div>
            <p className="text-xs text-on-surface-muted">Membership Fee</p>
            <p className="font-semibold text-on-surface mt-0.5">
              {formatRupees(member.fee)}
            </p>
          </div>

          <div>
            <p className="text-xs text-on-surface-muted">Start Date</p>
            <p className="font-medium text-on-surface mt-0.5">
              {formatDate(member.start_date)}
            </p>
          </div>

          <div>
            <p className="text-xs text-on-surface-muted">Expiry Date</p>
            <p className="font-medium text-on-surface mt-0.5">
              {formatDate(member.expiry_date)}
            </p>
            <p className="text-xs text-primary-600 dark:text-primary-400 font-medium">
              {daysRemaining < 0
                ? t.expiredAgo(Math.abs(daysRemaining))
                : t.expiresIn(daysRemaining)}
            </p>
          </div>

          <div>
            <p className="text-xs text-on-surface-muted">Payment Status</p>
            <span
              className={`inline-block font-semibold text-xs mt-1 px-2 py-0.5 rounded-full ${
                member.payment_status === 'Paid'
                  ? 'bg-status-active-bg text-status-active'
                  : 'bg-status-pending-bg text-status-pending'
              }`}
            >
              {member.payment_status}
            </span>
          </div>

          <div>
            <p className="text-xs text-on-surface-muted">Last Payment</p>
            <p className="font-medium text-on-surface mt-0.5">
              {member.last_payment_date
                ? formatDate(member.last_payment_date)
                : 'None recorded'}
            </p>
          </div>
        </div>
      </div>

      {/* WhatsApp Consent Management */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
          Communication Consent
        </h2>

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            {member.consent_whatsapp ? (
              <ShieldCheck className="h-5 w-5 text-status-active shrink-0" />
            ) : (
              <ShieldAlert className="h-5 w-5 text-status-expiring shrink-0" />
            )}
            <div>
              <p className="text-sm font-medium text-on-surface">
                {member.consent_whatsapp
                  ? t.profileConsentActive
                  : t.profileConsentInactive}
              </p>
              {member.consent_date && (
                <p className="text-xs text-on-surface-muted">
                  Recorded on {formatDate(member.consent_date)}
                </p>
              )}
            </div>
          </div>

          {member.consent_whatsapp ? (
            <Button
              variant="secondary"
              size="sm"
              loading={consentMutation.isPending}
              onClick={() => consentMutation.mutate(false)}
            >
              {t.profileWithdrawConsent}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              loading={consentMutation.isPending}
              onClick={() => consentMutation.mutate(true)}
            >
              Opt In
            </Button>
          )}
        </div>
      </div>

      {/* Payment History */}
      <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-3">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
          {t.profilePaymentHistory}
        </h2>

        {paymentsQuery.isLoading && <Skeleton lines={3} />}

        {!paymentsQuery.isLoading &&
          (!paymentsQuery.data || paymentsQuery.data.length === 0) && (
            <p className="text-sm text-on-surface-muted py-2">
              {t.profileNoPayments}
            </p>
          )}

        {!paymentsQuery.isLoading &&
          paymentsQuery.data &&
          paymentsQuery.data.length > 0 && (
            <div className="divide-y divide-border">
              {paymentsQuery.data.map((p) => (
                <div
                  key={p.payment_id}
                  className="flex items-center justify-between py-2.5 text-sm"
                >
                  <div>
                    <p className="font-semibold text-on-surface">
                      {formatRupees(p.amount)}
                    </p>
                    <p className="text-xs text-on-surface-muted">
                      {formatDate(p.paid_on)} • {p.mode}
                    </p>
                  </div>
                  <span className="font-mono text-xs text-on-surface-muted">
                    {p.payment_id}
                  </span>
                </div>
              ))}
            </div>
          )}
      </div>

      {/* Owner-only Actions */}
      {isOwner && (
        <div className="pt-2">
          <Button
            variant="ghost"
            size="sm"
            className="text-status-expired hover:bg-status-expired-bg w-full"
            icon={<Trash2 className="h-4 w-4" />}
            onClick={() => {
              if (window.confirm('Are you sure you want to archive this member?')) {
                showToast('Member archived (demo mode)', 'info');
                navigate('/members');
              }
            }}
          >
            {t.profileArchive}
          </Button>
        </div>
      )}
    </div>
  );
}
