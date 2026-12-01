import { useState, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useMembers, type MemberFilter } from '@/hooks/useMembers';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { MemberCardSkeleton } from '@/components/ui/Skeleton';
import { Search, Plus, Phone, Calendar, ArrowUpDown, ChevronRight } from 'lucide-react';
import { formatPhone, formatDate, daysDiff, todayIST, deriveMemberStatus } from '@/lib/date-utils';
import t from '@/i18n/en';

const FILTERS: MemberFilter[] = ['All', 'Active', 'Expiring', 'Expired', 'Pending', 'No Phone'];

export default function Members() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialFilter = (searchParams.get('filter') as MemberFilter) || 'All';

  const [filter, setFilter] = useState<MemberFilter>(
    FILTERS.includes(initialFilter) ? initialFilter : 'All'
  );
  const [search, setSearch] = useState('');

  const { data: members, isLoading, isError, refetch } = useMembers();
  const today = todayIST();

  const handleFilterChange = (newFilter: MemberFilter) => {
    setFilter(newFilter);
    setSearchParams(newFilter === 'All' ? {} : { filter: newFilter });
  };

  const filteredMembers = useMemo(() => {
    if (!members) return [];
    let list = members.map((m) => ({
      ...m,
      status: deriveMemberStatus(m.expiry_date, today),
    }));

    // Filter
    if (filter === 'Active') list = list.filter((m) => m.status === 'Active');
    else if (filter === 'Expiring') list = list.filter((m) => m.status === 'Expiring');
    else if (filter === 'Expired') list = list.filter((m) => m.status === 'Expired');
    else if (filter === 'Pending') list = list.filter((m) => m.payment_status === 'Pending');
    else if (filter === 'No Phone') list = list.filter((m) => !m.phone);

    // Search
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      list = list.filter((m) => {
        const nameMatch = m.name.toLowerCase().includes(q);
        const phoneMatch = m.phone ? m.phone.includes(q.replace(/\D/g, '')) : false;
        return nameMatch || phoneMatch;
      });
    }

    // Sort by expiry (ascending)
    list.sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));

    return list;
  }, [members, filter, search, today]);

  const getExpiryLabel = (expiryDate: string) => {
    const diff = daysDiff(today, expiryDate);
    if (diff < 0) {
      return t.expiredAgo(Math.abs(diff));
    }
    return t.expiresIn(diff);
  };

  return (
    <div className="p-4 sm:p-6 max-w-4xl mx-auto space-y-4">
      {/* Sticky Search and Filter Header */}
      <div className="sticky top-0 z-30 bg-surface/95 backdrop-blur pt-2 pb-3 space-y-3 border-b border-border -mx-4 px-4 sm:-mx-6 sm:px-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="text-xl font-bold tracking-tight text-on-surface">
            {t.membersTitle}
          </h1>
          <span className="text-xs text-on-surface-muted font-medium">
            {filteredMembers.length} member{filteredMembers.length === 1 ? '' : 's'}
          </span>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-muted" />
          <input
            type="search"
            inputMode="text"
            placeholder={t.membersSearch}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-border bg-surface-raised pl-10 pr-4 py-2.5 text-input text-on-surface placeholder:text-on-surface-muted focus:outline-none focus:ring-2 focus:ring-primary-500 min-h-touch touch-manipulation"
          />
        </div>

        {/* Filter Chips */}
        <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar text-xs">
          {FILTERS.map((f) => (
            <button
              key={f}
              onClick={() => handleFilterChange(f)}
              className={`rounded-full px-3.5 py-1.5 font-medium whitespace-nowrap min-h-touch flex items-center transition-colors ${
                filter === f
                  ? 'bg-primary-600 text-white'
                  : 'bg-surface-raised text-on-surface border border-border hover:bg-surface-overlay'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isLoading && (
        <div className="space-y-3">
          {Array.from({ length: 5 }, (_, i) => (
            <MemberCardSkeleton key={i} />
          ))}
        </div>
      )}

      {isError && (
        <ErrorState
          message="Failed to load member records"
          onRetry={() => refetch()}
        />
      )}

      {!isLoading && !isError && filteredMembers.length === 0 && (
        <EmptyState
          message={search || filter !== 'All' ? t.membersEmptyFiltered : t.membersEmpty}
          actionLabel={search || filter !== 'All' ? undefined : t.membersAdd}
          onAction={() => navigate('/members/add')}
        />
      )}

      {!isLoading && !isError && filteredMembers.length > 0 && (
        <div className="space-y-2.5 pb-20">
          {filteredMembers.map((member) => (
            <Card
              key={member.member_id}
              onClick={() => navigate(`/members/${member.member_id}`)}
              className="flex items-center justify-between p-3.5 sm:p-4 hover:border-primary-400 group"
            >
              <div className="space-y-1 min-w-0 pr-3">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-on-surface truncate text-base">
                    {member.name}
                  </p>
                  <Badge status={member.status} />
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-on-surface-muted">
                  <span className="font-medium text-primary-600 dark:text-primary-400">
                    {member.plan}
                  </span>
                  <span>•</span>
                  <span>{getExpiryLabel(member.expiry_date)}</span>
                  {member.phone && (
                    <>
                      <span>•</span>
                      <span className="font-mono">{formatPhone(member.phone)}</span>
                    </>
                  )}
                </div>
              </div>

              <ChevronRight className="h-5 w-5 text-on-surface-muted group-hover:text-primary-600 shrink-0" />
            </Card>
          ))}
        </div>
      )}

      {/* Floating Add Member Button */}
      <button
        onClick={() => navigate('/members/add')}
        className="fixed bottom-20 right-4 sm:right-8 z-30 flex h-14 w-14 items-center justify-center rounded-full bg-primary-600 text-white shadow-xl hover:bg-primary-700 active:scale-95 transition-transform min-h-touch min-w-touch"
        aria-label={t.membersAdd}
      >
        <Plus className="h-7 w-7" />
      </button>
    </div>
  );
}
