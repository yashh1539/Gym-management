import type { Member, Payment, DashboardSummary } from '@/lib/schemas';
import { addMonths, PLAN_MONTHS, todayIST, deriveMemberStatus } from '@/lib/date-utils';

const today = todayIST();

export const mockUsers = [
  { user_id: 'owner', name: 'Raj Sharma', role: 'owner' as const, pin: '123456', active: true, session_version: 1, failed_count: 0, locked_until: '' },
  { user_id: 'staff1', name: 'Priya', role: 'staff' as const, pin: '1234', active: true, session_version: 1, failed_count: 0, locked_until: '' },
];

export const mockMembers: Member[] = [
  {
    member_id: 'GYM-001',
    name: 'Amit Singh',
    phone: '919876543210',
    plan: 'Monthly',
    plan_months: 1,
    fee: 1200,
    start_date: '2026-11-01',
    expiry_date: addMonths('2026-11-01', 1),
    payment_status: 'Paid',
    last_payment_date: '2026-11-01',
    last_reminder_date: null,
    last_payment_ref: 'manual-seed-001',
    consent_whatsapp: true,
    consent_date: '2026-11-01',
    status: 'Active',
  },
  {
    member_id: 'GYM-002',
    name: 'Rohit Kumar',
    phone: '919000000001',
    plan: 'Quarterly',
    plan_months: 3,
    fee: 3000,
    start_date: '2026-09-15',
    expiry_date: addMonths('2026-09-15', 3),
    payment_status: 'Paid',
    last_payment_date: '2026-09-15',
    last_reminder_date: null,
    last_payment_ref: 'manual-seed-002',
    consent_whatsapp: true,
    consent_date: '2026-09-15',
    status: 'Active',
  },
  {
    member_id: 'GYM-003',
    name: 'Sneha Patel',
    phone: '918765432109',
    plan: 'Monthly',
    plan_months: 1,
    fee: 1000,
    start_date: '2026-11-25',
    expiry_date: addMonths('2026-11-25', 1),
    payment_status: 'Paid',
    last_payment_date: '2026-11-25',
    last_reminder_date: null,
    last_payment_ref: 'manual-seed-003',
    consent_whatsapp: false,
    consent_date: null,
    status: 'Active',
  },
  {
    member_id: 'GYM-004',
    name: 'Vikram Joshi',
    phone: null,
    plan: 'Half-yearly',
    plan_months: 6,
    fee: 5000,
    start_date: '2026-05-01',
    expiry_date: addMonths('2026-05-01', 6),
    payment_status: 'Pending',
    last_payment_date: null,
    last_reminder_date: null,
    last_payment_ref: null,
    consent_whatsapp: false,
    consent_date: null,
    status: 'Expired',
  },
  {
    member_id: 'GYM-005',
    name: 'Deepak Verma',
    phone: '917654321098',
    plan: 'Yearly',
    plan_months: 12,
    fee: 10000,
    start_date: '2026-01-01',
    expiry_date: addMonths('2026-01-01', 12),
    payment_status: 'Paid',
    last_payment_date: '2026-01-01',
    last_reminder_date: null,
    last_payment_ref: 'manual-seed-005',
    consent_whatsapp: true,
    consent_date: '2026-01-01',
    status: 'Active',
  },
  {
    member_id: 'GYM-006',
    name: 'Anjali Mehra',
    phone: '919111222333',
    plan: 'Monthly',
    plan_months: 1,
    fee: 1200,
    start_date: '2026-11-28',
    expiry_date: addMonths('2026-11-28', 1),
    payment_status: 'Paid',
    last_payment_date: '2026-11-28',
    last_reminder_date: null,
    last_payment_ref: 'manual-seed-006',
    consent_whatsapp: true,
    consent_date: '2026-11-28',
    status: 'Active',
  },
  {
    member_id: 'GYM-007',
    name: 'Suresh Yadav',
    phone: '919222333444',
    plan: 'Monthly',
    plan_months: 1,
    fee: 1000,
    start_date: '2026-10-15',
    expiry_date: addMonths('2026-10-15', 1),
    payment_status: 'Pending',
    last_payment_date: null,
    last_reminder_date: null,
    last_payment_ref: null,
    consent_whatsapp: true,
    consent_date: '2026-10-15',
    status: 'Expired',
  },
];

// Re-compute status dynamically
mockMembers.forEach((m) => {
  m.status = deriveMemberStatus(m.expiry_date, today);
});

export const mockPayments: Payment[] = [
  {
    payment_id: 'PAY-001',
    member_id: 'GYM-001',
    amount: 1200,
    mode: 'Cash',
    payment_ref: 'manual-seed-001',
    paid_on: '2026-11-01',
    recorded_by: 'owner',
    created_at: '2026-11-01T10:00:00+05:30',
  },
  {
    payment_id: 'PAY-002',
    member_id: 'GYM-002',
    amount: 3000,
    mode: 'UPI',
    payment_ref: 'manual-seed-002',
    paid_on: '2026-09-15',
    recorded_by: 'owner',
    created_at: '2026-09-15T09:30:00+05:30',
  },
  {
    payment_id: 'PAY-003',
    member_id: 'GYM-003',
    amount: 1000,
    mode: 'Cash',
    payment_ref: 'manual-seed-003',
    paid_on: '2026-11-25',
    recorded_by: 'staff1',
    created_at: '2026-11-25T11:00:00+05:30',
  },
  {
    payment_id: 'PAY-004',
    member_id: 'GYM-005',
    amount: 10000,
    mode: 'Razorpay',
    payment_ref: 'manual-seed-005',
    paid_on: '2026-01-01',
    recorded_by: 'owner',
    created_at: '2026-01-01T08:00:00+05:30',
  },
  {
    payment_id: 'PAY-005',
    member_id: 'GYM-006',
    amount: 1200,
    mode: 'Cash',
    payment_ref: 'manual-seed-006',
    paid_on: '2026-11-28',
    recorded_by: 'staff1',
    created_at: '2026-11-28T14:00:00+05:30',
  },
];

export function getMockDashboardSummary(): DashboardSummary {
  const t = todayIST();
  const thisMonth = t.slice(0, 7); // YYYY-MM
  const lastMonthDate = new Date(t + 'T00:00:00Z');
  lastMonthDate.setUTCMonth(lastMonthDate.getUTCMonth() - 1);
  const lastMonth = lastMonthDate.toISOString().slice(0, 7);

  const active = mockMembers.filter((m) => deriveMemberStatus(m.expiry_date, t) === 'Active').length;
  const expiring = mockMembers.filter((m) => deriveMemberStatus(m.expiry_date, t) === 'Expiring').length;
  const expired = mockMembers.filter((m) => deriveMemberStatus(m.expiry_date, t) === 'Expired').length;
  const pending = mockMembers.filter((m) => m.payment_status === 'Pending').length;

  const collectedToday = mockPayments
    .filter((p) => p.paid_on === t)
    .reduce((sum, p) => sum + p.amount, 0);
  const collectedThisMonth = mockPayments
    .filter((p) => p.paid_on.startsWith(thisMonth))
    .reduce((sum, p) => sum + p.amount, 0);
  const collectedLastMonth = mockPayments
    .filter((p) => p.paid_on.startsWith(lastMonth))
    .reduce((sum, p) => sum + p.amount, 0);

  const planMix: Record<string, number> = {};
  for (const m of mockMembers) {
    planMix[m.plan] = (planMix[m.plan] || 0) + 1;
  }

  return {
    total: mockMembers.length,
    active,
    expiring,
    expired,
    pending,
    collected_today: collectedToday,
    collected_this_month: collectedThisMonth,
    collected_last_month: collectedLastMonth,
    plan_mix: planMix,
  };
}
