import { clsx } from 'clsx';
import type { ReactNode } from 'react';

interface BadgeProps {
  status: 'Active' | 'Expiring' | 'Expired' | 'Pending' | 'Paid';
  children?: ReactNode;
}

const statusConfig = {
  Active: { class: 'badge-active', label: '● Active' },
  Expiring: { class: 'badge-expiring', label: '⚠ Expiring' },
  Expired: { class: 'badge-expired', label: '✕ Expired' },
  Pending: { class: 'badge-pending', label: '◷ Pending' },
  Paid: { class: 'badge-active', label: '✓ Paid' },
};

export function Badge({ status, children }: BadgeProps) {
  const cfg = statusConfig[status];
  return (
    <span className={clsx(cfg.class)} role="status">
      {children || cfg.label}
    </span>
  );
}
