import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import {
  IndianRupee,
  Users,
  TrendingUp,
  PieChart,
  Calendar,
  RefreshCw,
} from 'lucide-react';
import { formatRupees } from '@/lib/date-utils';
import t from '@/i18n/en';

export default function Reports() {
  const { data: summary, isLoading, isError, refetch } = useQuery({
    queryKey: ['report-summary'],
    queryFn: ({ signal }) => api.getReportSummary(signal),
  });

  // Mock past 6 months collection data for the SVG bar chart
  const monthlyData = [
    { month: 'Jun', amount: 35000 },
    { month: 'Jul', amount: 42000 },
    { month: 'Aug', amount: 38000 },
    { month: 'Sep', amount: 48000 },
    { month: 'Oct', amount: 51000 },
    { month: 'Nov', amount: summary?.collected_this_month || 45000 },
  ];

  const maxAmount = Math.max(...monthlyData.map((d) => d.amount), 60000);

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-6 pb-20">
      {/* Top Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-on-surface">
            {t.reportsTitle}
          </h1>
          <p className="text-xs text-on-surface-muted mt-0.5">
            Owner Executive Financial & Member Analytics
          </p>
        </div>
        <button
          onClick={() => refetch()}
          className="text-primary-600 dark:text-primary-400 hover:underline min-h-touch min-w-touch flex items-center justify-center px-2"
          aria-label="Refresh reports"
        >
          <RefreshCw className="h-4 w-4" />
        </button>
      </div>

      {isLoading && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
            <Skeleton className="h-24 rounded-2xl" />
          </div>
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      )}

      {isError && (
        <ErrorState
          message="Failed to load gym business report."
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && summary && (
        <>
          {/* Revenue Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Card className="bg-primary-50 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800 p-4">
              <p className="text-xs font-medium text-primary-800 dark:text-primary-300">
                {t.homeCollectedToday}
              </p>
              <p className="text-2xl font-extrabold text-on-surface mt-1">
                {formatRupees(summary.collected_today)}
              </p>
            </Card>

            <Card className="bg-primary-50 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800 p-4">
              <p className="text-xs font-medium text-primary-800 dark:text-primary-300">
                {t.homeCollectedMonth}
              </p>
              <p className="text-2xl font-extrabold text-on-surface mt-1">
                {formatRupees(summary.collected_this_month)}
              </p>
            </Card>

            <Card className="bg-surface-raised p-4">
              <p className="text-xs font-medium text-on-surface-muted">
                Last Month
              </p>
              <p className="text-2xl font-extrabold text-on-surface mt-1">
                {formatRupees(summary.collected_last_month)}
              </p>
            </Card>
          </div>

          {/* Member Counts */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div className="rounded-xl border border-border bg-surface-raised p-3 text-center">
              <p className="text-xs text-on-surface-muted">Total Members</p>
              <p className="text-xl font-bold text-on-surface mt-0.5">{summary.total}</p>
            </div>
            <div className="rounded-xl border border-status-active-bg bg-status-active-bg/20 p-3 text-center">
              <p className="text-xs text-status-active font-medium">Active</p>
              <p className="text-xl font-bold text-status-active mt-0.5">{summary.active}</p>
            </div>
            <div className="rounded-xl border border-status-expiring-bg bg-status-expiring-bg/20 p-3 text-center">
              <p className="text-xs text-status-expiring font-medium">Expiring</p>
              <p className="text-xl font-bold text-status-expiring mt-0.5">{summary.expiring}</p>
            </div>
            <div className="rounded-xl border border-status-expired-bg bg-status-expired-bg/20 p-3 text-center">
              <p className="text-xs text-status-expired font-medium">Expired</p>
              <p className="text-xl font-bold text-status-expired mt-0.5">{summary.expired}</p>
            </div>
            <div className="rounded-xl border border-status-pending-bg bg-status-pending-bg/20 p-3 text-center col-span-2 sm:col-span-1">
              <p className="text-xs text-status-pending font-medium">Pending</p>
              <p className="text-xl font-bold text-status-pending mt-0.5">{summary.pending}</p>
            </div>
          </div>

          {/* Lightweight SVG Monthly Collections Bar Chart */}
          <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
                {t.reportsMonthlyCollections} (Last 6 Months)
              </h2>
              <span className="text-xs text-on-surface-muted font-mono">Rupees (₹)</span>
            </div>

            <div className="pt-2">
              <svg viewBox="0 0 500 200" className="w-full h-48 overflow-visible" aria-label="Collections bar chart">
                {/* Horizontal reference grid lines */}
                <line x1="40" y1="20" x2="480" y2="20" stroke="currentColor" className="text-border" strokeDasharray="3 3" />
                <line x1="40" y1="80" x2="480" y2="80" stroke="currentColor" className="text-border" strokeDasharray="3 3" />
                <line x1="40" y1="140" x2="480" y2="140" stroke="currentColor" className="text-border" strokeDasharray="3 3" />
                <line x1="40" y1="170" x2="480" y2="170" stroke="currentColor" className="text-border" />

                {/* Bars */}
                {monthlyData.map((d, idx) => {
                  const barWidth = 40;
                  const x = 70 + idx * 70;
                  const barHeight = (d.amount / maxAmount) * 140;
                  const y = 170 - barHeight;

                  return (
                    <g key={d.month} className="group">
                      <rect
                        x={x}
                        y={y}
                        width={barWidth}
                        height={barHeight}
                        rx="6"
                        className="fill-primary-600 dark:fill-primary-500 hover:fill-primary-700 transition-colors"
                      />
                      {/* Amount above bar */}
                      <text
                        x={x + barWidth / 2}
                        y={y - 6}
                        textAnchor="middle"
                        className="text-[10px] fill-on-surface-muted font-mono font-medium"
                      >
                        ₹{(d.amount / 1000).toFixed(0)}k
                      </text>
                      {/* Month label below bar */}
                      <text
                        x={x + barWidth / 2}
                        y="188"
                        textAnchor="middle"
                        className="text-[12px] fill-on-surface font-semibold"
                      >
                        {d.month}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* Plan Distribution Breakdown */}
          <div className="rounded-2xl border border-border bg-surface-raised p-5 space-y-4">
            <h2 className="text-sm font-semibold uppercase tracking-wider text-on-surface-muted">
              {t.reportsPlanMix}
            </h2>

            <div className="space-y-3">
              {Object.entries(summary.plan_mix || {}).map(([plan, count]) => {
                const pct = summary.total > 0 ? Math.round((count / summary.total) * 100) : 0;
                return (
                  <div key={plan} className="space-y-1">
                    <div className="flex justify-between text-xs font-medium">
                      <span className="text-on-surface">{plan}</span>
                      <span className="text-on-surface-muted">
                        {count} members ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-surface-overlay overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary-600 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
