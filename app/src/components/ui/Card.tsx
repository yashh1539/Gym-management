import type { ReactNode } from 'react';
import { clsx } from 'clsx';

interface CardProps {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  as?: 'div' | 'button';
}

export function Card({ children, className, onClick, as = 'div' }: CardProps) {
  const Tag = onClick ? 'button' : as;
  return (
    <Tag
      onClick={onClick}
      className={clsx(
        'rounded-2xl border border-border bg-surface-raised p-4',
        'transition-colors',
        onClick && 'cursor-pointer hover:bg-surface-overlay active:bg-surface-overlay min-h-touch touch-manipulation text-left w-full',
        className,
      )}
    >
      {children}
    </Tag>
  );
}
