// Date and phone utility functions.
// These are shared between client and n8n (copy to n8n Code nodes as needed).

/** Plan durations in months */
export const PLAN_MONTHS: Record<string, number> = {
  'Monthly': 1,
  'Quarterly': 3,
  'Half-yearly': 6,
  'Yearly': 12,
};

export const PLAN_OPTIONS = ['Monthly', 'Quarterly', 'Half-yearly', 'Yearly'] as const;
export type PlanType = (typeof PLAN_OPTIONS)[number];

/**
 * Add months to an ISO date string, handling month-end safely.
 * 31 Jan + 1 month = 28/29 Feb; 31 Aug + 6 months = 28/29 Feb.
 */
export function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const total = (m - 1) + months;
  const ny = y + Math.floor(total / 12);
  const nm = total % 12;
  const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return (
    String(ny) +
    '-' +
    String(nm + 1).padStart(2, '0') +
    '-' +
    String(Math.min(d, lastDay)).padStart(2, '0')
  );
}

/**
 * Get today's date in IST as YYYY-MM-DD.
 * Always uses Asia/Kolkata timezone, never device local time.
 */
export function todayIST(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}

/**
 * Normalize a phone number to 91XXXXXXXXXX format.
 * Returns null for invalid numbers.
 */
export function normPhone(raw: string | null | undefined): string | null {
  let p = String(raw || '').replace(/\D/g, '');
  if (p.length === 12 && p.startsWith('91')) p = p.slice(2);
  if (p.length === 11 && p.startsWith('0')) p = p.slice(1);
  return /^[6-9]\d{9}$/.test(p) ? '91' + p : null;
}

/**
 * Format a 91XXXXXXXXXX phone number for display: +91 XXXXX XXXXX
 */
export function formatPhone(phone: string | null | undefined): string {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    const local = digits.slice(2);
    return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
  }
  return phone;
}

/**
 * Derive member status from expiry date.
 * Active: expiry >= today + 4 days
 * Expiring: today <= expiry <= today + 3 days
 * Expired: expiry < today
 */
export function deriveMemberStatus(expiryDate: string, today?: string): 'Active' | 'Expiring' | 'Expired' {
  const t = today || todayIST();
  const diff = daysDiff(t, expiryDate);
  if (diff < 0) return 'Expired';
  if (diff <= 3) return 'Expiring';
  return 'Active';
}

/**
 * Calculate days between two YYYY-MM-DD dates.
 * Positive if end > start.
 */
export function daysDiff(start: string, end: string): number {
  const s = new Date(start + 'T00:00:00Z');
  const e = new Date(end + 'T00:00:00Z');
  return Math.round((e.getTime() - s.getTime()) / 86400000);
}

/**
 * Format a YYYY-MM-DD date to a human-readable format.
 */
export function formatDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number) as [number, number, number];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${d} ${months[m - 1]} ${y}`;
}

/**
 * Format amount in rupees: ₹1,200
 */
export function formatRupees(amount: number): string {
  return '₹' + amount.toLocaleString('en-IN');
}

/**
 * Validate a YYYY-MM-DD date string.
 */
export function isValidDate(dateStr: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return false;
  const [y, m, d] = dateStr.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

/**
 * Check if a start_date is within the allowed range (±366 days from today).
 */
export function isStartDateInRange(startDate: string, today?: string): boolean {
  const t = today || todayIST();
  const diff = Math.abs(daysDiff(t, startDate));
  return diff <= 366;
}

/**
 * Generate a UUID v4 (for payment_ref).
 */
export function uuid(): string {
  return crypto.randomUUID();
}
