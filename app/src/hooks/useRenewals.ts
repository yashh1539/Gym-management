import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api-client';

export function useRenewals(days = 7) {
  return useQuery({
    queryKey: ['renewals', days],
    queryFn: ({ signal }) => api.getRenewals(days, signal),
    staleTime: 1000 * 60 * 2,
  });
}
