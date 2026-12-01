import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useMembers } from '@/hooks/useMembers';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { DashboardSkeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { Users, Clock, AlertTriangle, AlertCircle, IndianRupee, RefreshCw, UserPlus } from 'lucide-react';
import { formatRupees, todayIST, deriveMemberStatus } from '@/lib/date-utils';
import t from '@/i18n/en';

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [lastRefreshed, setLastRefreshed] = useState<string>(
    new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  );

  const isOwner = user?.role === 'owner';

  // Members query (available for both owner and staff)
  const membersQuery = useMembers();

  // Report query for owner only
  const reportQuery = useQuery({
    queryKey: ['report-summary'],
    queryFn: ({ signal }) => api.getReportSummary(signal),
    enabled: isOwner,
  });

  const today = todayIST();

  // Derived counts from members data
  const counts = useMemo(() => {
    if (!membersQuery.data) return { active: 0, expiring: 0, expired: 0, pending: 0 };
    let active = 0;
    let expiring = 0;
    let expired = 0;
    let pending = 0;

    for (const m of membersQuery.data) {
      const status = deriveMemberStatus(m.expiry_date, today);
      if (status === 'Active') active++;
      if (status === 'Expiring') expiring++;
      if (status === 'Expired') expired++;
      if (m.payment_status === 'Pending') pending++;
    }

    return { active, expiring, expired, pending };
  }, [membersQuery.data, today]);

  const handleRefresh = async () => {
    await Promise.all([
      membersQuery.refetch(),
      isOwner ? reportQuery.refetch() : Promise.resolve(),
    ]);
    setLastRefreshed(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  const isLoading = membersQuery.isLoading || (isOwner && reportQuery.isLoading);
  const isError = membersQuery.isError || (isOwner && reportQuery.isError);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-on-surface">
            {t.homeGreeting(user?.name || '')}
          </h1>
          <p className="text-sm text-on-surface-muted flex items-center gap-1.5 mt-0.5">
            <span>{t.homeLastUpdated(lastRefreshed)}</span>
            <button
              onClick={handleRefresh}
              className="text-primary-600 dark:text-primary-400 hover:underline min-h-touch min-w-touch flex items-center justify-center -ml-2 px-2"
              aria-label="Refresh data"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => navigate('/members/add')}
          icon={<UserPlus className="h-4 w-4" />}
        >
          {t.membersAdd}
        </Button>
      </div>

      {isLoading && <DashboardSkeleton />}

      {isError && (
        <ErrorState
          message="Could not load gym summary"
          onRetry={handleRefresh}
        />
      )}

      {!isLoading && !isError && (
        <>
          {/* Main 4 Metric Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Card
              onClick={() => navigate('/members?filter=Active')}
              className="border-l-4 border-l-status-active hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-status-active mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider">{t.homeActive}</span>
                <Users className="h-4 w-4" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-on-surface">
                {counts.active}
              </p>
            </Card>

            <Card
              onClick={() => navigate('/members?filter=Expiring')}
              className="border-l-4 border-l-status-expiring hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-status-expiring mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider">{t.homeExpiring}</span>
                <Clock className="h-4 w-4" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-on-surface">
                {counts.expiring}
              </p>
            </Card>

            <Card
              onClick={() => navigate('/members?filter=Expired')}
              className="border-l-4 border-l-status-expired hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-status-expired mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider">{t.homeExpired}</span>
                <AlertTriangle className="h-4 w-4" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-on-surface">
                {counts.expired}
              </p>
            </Card>

            <Card
              onClick={() => navigate('/members?filter=Pending')}
              className="border-l-4 border-l-status-pending hover:shadow-sm"
            >
              <div className="flex items-center justify-between text-status-pending mb-1">
                <span className="text-xs font-semibold uppercase tracking-wider">{t.homePending}</span>
                <AlertCircle className="h-4 w-4" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-on-surface">
                {counts.pending}
              </p>
            </Card>
          </div>

          {/* Owner Revenue Summary */}
          {isOwner && reportQuery.data && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
                Collections Overview
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Card className="flex items-center gap-4 bg-primary-50 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800">
                  <div className="h-12 w-12 rounded-xl bg-primary-600 text-white flex items-center justify-center shrink-0">
                    <IndianRupee className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-primary-800 dark:text-primary-300">
                      {t.homeCollectedToday}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-on-surface">
                      {formatRupees(reportQuery.data.collected_today)}
                    </p>
                  </div>
                </Card>

                <Card className="flex items-center gap-4 bg-primary-50 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800">
                  <div className="h-12 w-12 rounded-xl bg-primary-700 text-white flex items-center justify-center shrink-0">
                    <IndianRupee className="h-6 w-6" />
                  </div>
                  <div>
                    <p className="text-xs font-medium text-primary-800 dark:text-primary-300">
                      {t.homeCollectedMonth}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-on-surface">
                      {formatRupees(reportQuery.data.collected_this_month)}
                    </p>
                  </div>
                </Card>
              </div>
            </div>
          )}

          {/* Quick Action Navigation */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Card
              onClick={() => navigate('/renewals')}
              className="flex items-center justify-between p-4 hover:border-primary-500"
            >
              <div>
                <p className="font-semibold text-on-surface">{t.renewalsTitle}</p>
                <p className="text-sm text-on-surface-muted">View upcoming member renewals</p>
              </div>
              <Button variant="ghost" size="sm">
                View &rarr;
              </Button>
            </Card>

            <Card
              onClick={() => navigate('/members')}
              className="flex items-center justify-between p-4 hover:border-primary-500"
            >
              <div>
                <p className="font-semibold text-on-surface">{t.membersTitle}</p>
                <p className="text-sm text-on-surface-muted">Search and manage all members</p>
              </div>
              <Button variant="ghost" size="sm">
                View &rarr;
              </Button>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
