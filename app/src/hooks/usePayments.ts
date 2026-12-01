import { useMutation, useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api-client';
import type { RecordPaymentInput } from '@/lib/schemas';

export function useRecordPayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: RecordPaymentInput) => api.recordPayment(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['members'] });
    },
  });
}
