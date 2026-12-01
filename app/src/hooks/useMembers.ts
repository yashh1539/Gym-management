import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { Member, CreateMemberInput, UpdateMemberInput } from '@/lib/schemas';
import { useMemo, useState, useCallback } from 'react';
import { deriveMemberStatus, todayIST } from '@/lib/date-utils';

const MEMBERS_KEY = ['members'] as const;

export function useMembers() {
  return useQuery({
    queryKey: MEMBERS_KEY,
    queryFn: ({ signal }) => api.getMembers(signal),
    staleTime: 1000 * 60 * 2,
  });
}

export function useMember(id: string) {
  const membersQuery = useMembers();
  const member = useMemo(
    () => membersQuery.data?.find((m) => m.member_id === id) ?? null,
    [membersQuery.data, id],
  );
  return { ...membersQuery, data: member };
}

export type MemberFilter = 'All' | 'Active' | 'Expiring' | 'Expired' | 'Pending' | 'No Phone';

export function useFilteredMembers(filter: MemberFilter, search: string) {
  const { data: members, ...rest } = useMembers();
  const today = todayIST();

  const filtered = useMemo(() => {
    if (!members) return [];
    let result = members.map((m) => ({
      ...m,
      status: deriveMemberStatus(m.expiry_date, today),
    }));

    // Apply filter
    switch (filter) {
      case 'Active':
        result = result.filter((m) => m.status === 'Active');
        break;
      case 'Expiring':
        result = result.filter((m) => m.status === 'Expiring');
        break;
      case 'Expired':
        result = result.filter((m) => m.status === 'Expired');
        break;
      case 'Pending':
        result = result.filter((m) => m.payment_status === 'Pending');
        break;
      case 'No Phone':
        result = result.filter((m) => !m.phone);
        break;
    }

    // Apply search
    if (search.trim()) {
      const q = search.toLowerCase().trim();
      result = result.filter((m) => {
        const nameMatch = m.name.toLowerCase().includes(q);
        const phoneMatch = m.phone
          ? m.phone.slice(-4).includes(q) || m.phone.includes(q.replace(/\D/g, ''))
          : false;
        return nameMatch || phoneMatch;
      });
    }

    // Sort by expiry (soonest first)
    result.sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));

    return result;
  }, [members, filter, search, today]);

  return { data: filtered, ...rest };
}

export function useCreateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateMemberInput) => api.createMember(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MEMBERS_KEY });
    },
  });
}

export function useUpdateMember() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: UpdateMemberInput) => api.updateMember(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: MEMBERS_KEY });
    },
  });
}

export function useSearchMembers() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<MemberFilter>('All');
  const debouncedSet = useCallback((value: string) => {
    setSearch(value);
  }, []);
  return { search, filter, setSearch: debouncedSet, setFilter };
}
