import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRenewals } from '@/hooks/useRenewals';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MemberCardSkeleton } from '@/components/ui/Skeleton';
import { Phone, MessageCircle, CreditCard, RefreshCw } from 'lucide-react';
import {
  formatPhone,
  formatDate,
  daysDiff,
  todayIST,
  formatRupees,
} from '@/lib/date-utils';
import type { Member } from '@/lib/schemas';
import t from '@/i18n/en';

interface RenewalGroups {
  today: Member[];
  next3: Member[];
  next7: Member[];
  recentlyExpired: Member[];
}

export default function Renewals() {
  const navigate = useNavigate();
  const { data: members, isLoading, isError, refetch } = useRenewals(7);
  const today = todayIST();

  const groups = useMemo<RenewalGroups>(() => {
    if (!members) return { today: [], next3: [], next7: [], recentlyExpired: [] };

    const g: RenewalGroups = {
      today: [],
      next3: [],
      next7: [],
      recentlyExpired: [],
    };

    for (const m of members) {
      const diff = daysDiff(today, m.expiry_date);
      if (diff === 0) {
        g.today.push(m);
      } else if (diff > 0 && diff <= 3) {
        g.next3.push(m);
      } else if (diff > 3 && diff <= 7) {
        g.next7.push(m);
      } else if (diff < 0) {
        g.recentlyExpired.push(m);
      }
    }

    return g;
  }, [members, today]);

  const totalDue =
    groups.today.length +
    groups.next3.length +
    groups.next7.length +
    groups.recentlyExpired.length;

  const renderMemberRow = (member: Member) => {
    const diff = daysDiff(today, member.expiry_date);
    const rawPhone = member.phone?.replace(/\D/g, '') || '';
    const reminderMsg = encodeURIComponent(
      `Hi ${member.name}, your gym membership ${
        diff < 0 ? 'expired' : 'is expiring'
      } on ${formatDate(member.expiry_date)}. Please renew to continue your workouts! - Gym Manager`
    );
    const waUrl = rawPhone ? `https://wa.me/${rawPhone}?text=${reminderMsg}` : '';

    return (
      <Card
        key={member.member_id}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span
              onClick={() => navigate(`/members/${member.member_id}`)}
              className="font-semibold text-base text-on-surface hover:text-primary-600 cursor-pointer"
            >
              {member.name}
            </span>
            <Badge status={member.status} />
          </div>

          <p className="text-xs text-on-surface-muted">
            <span>{member.plan}</span> •{' '}
            <span className="font-semibold text-on-surface">
              {formatRupees(member.fee)}
            </span>{' '}
            •{' '}
            <span className="text-primary-600 dark:text-primary-400 font-medium">
              {diff < 0 ? t.expiredAgo(Math.abs(diff)) : t.expiresIn(diff)}
            </span>
            {member.phone && (
              <>
                {' '}
                • <span className="font-mono">{formatPhone(member.phone)}</span>
              </>
            )}
          </p>
        </div>

        {/* 1-Tap Action Buttons */}
        <div className="flex items-center gap-2 shrink-0">
          {member.phone && (
            <>
              <a
                href={`tel:${member.phone}`}
                className="flex items-center justify-center h-10 w-10 rounded-xl bg-surface-overlay hover:bg-surface-raised border border-border text-primary-600 min-h-touch min-w-touch"
                aria-label={`Call ${member.name}`}
              >
                <Phone className="h-4 w-4" />
              </a>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center h-10 w-10 rounded-xl bg-surface-overlay hover:bg-surface-raised border border-border text-status-active min-h-touch min-w-touch"
                aria-label={`WhatsApp ${member.name}`}
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </>
          )}

          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate(`/members/${member.member_id}/payment`)}
            icon={<CreditCard className="h-4 w-4" />}
          >
            Renew
          </Button>
        </div>
      </Card>
    );
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6 pb-20">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-on-surface">
            {t.renewalsTitle}
          </h1>
          <p className="text-xs text-on-surface-muted mt-0.5">
            {totalDue} member{totalDue === 1 ? '' : 's'} needing attention
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="text-primary-600 dark:text-primary-400 hover:underline min-h-touch min-w-touch flex items-center justify-center px-2"
          aria-label="Refresh renewals"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {isLoading && (
        <div className="space-y-3">
          <MemberCardSkeleton />
          <MemberCardSkeleton />
          <MemberCardSkeleton />
        </div>
      )}

      {isError && (
        <ErrorState
          message="Failed to load renewals data."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && totalDue === 0 && (
        <EmptyState message={t.renewalsEmpty} />
      )}

      {!isLoading && !isError && totalDue > 0 && (
        <div className="space-y-6">
          {/* Due Today */}
          {groups.today.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-status-expiring flex items-center gap-2">
                <span>●</span> {t.renewalsToday} ({groups.today.length})
              </h2>
              <div className="space-y-2.5">
                {groups.today.map(renderMemberRow)}
              </div>
            </div>
          )}

          {/* Next 3 Days */}
          {groups.next3.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-status-expiring flex items-center gap-2">
                <span>●</span> {t.renewalsNext3} ({groups.next3.length})
              </h2>
              <div className="space-y-2.5">
                {groups.next3.map(renderMemberRow)}
              </div>
            </div>
          )}

          {/* Next 7 Days */}
          {groups.next7.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 flex items-center gap-2">
                <span>●</span> {t.renewalsNext7} ({groups.next7.length})
              </h2>
              <div className="space-y-2.5">
                {groups.next7.map(renderMemberRow)}
              </div>
            </div>
          )}

          {/* Recently Expired */}
          {groups.recentlyExpired.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold uppercase tracking-wider text-status-expired flex items-center gap-2">
                <span>✕</span> {t.renewalsRecentlyExpired} ({groups.recentlyExpired.length})
              </h2>
              <div className="space-y-2.5">
                {groups.recentlyExpired.map(renderMemberRow)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
