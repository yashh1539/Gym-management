import { z } from 'zod';
import { PLAN_OPTIONS } from './date-utils';

// ============================================================
// Shared Zod schemas for validation (client + mock server)
// ============================================================

export const phoneSchema = z
  .string()
  .optional()
  .transform((v) => v?.trim() || undefined)
  .refine(
    (v) => {
      if (!v) return true; // empty is allowed
      const digits = v.replace(/\D/g, '');
      let p = digits;
      if (p.length === 12 && p.startsWith('91')) p = p.slice(2);
      if (p.length === 11 && p.startsWith('0')) p = p.slice(1);
      return /^[6-9]\d{9}$/.test(p);
    },
    { message: 'Invalid Indian phone number' }
  );

export const nameSchema = z
  .string()
  .min(2, 'Name must be at least 2 characters')
  .max(80, 'Name must be at most 80 characters')
  .transform((v) => v.trim());

export const feeSchema = z
  .number({ coerce: true })
  .int('Fee must be a whole number')
  .min(0, 'Fee cannot be negative')
  .max(100000, 'Fee cannot exceed ₹1,00,000');

export const planSchema = z.enum(PLAN_OPTIONS);

export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD format')
  .refine(
    (v) => {
      const [y, m, d] = v.split('-').map(Number);
      if (y === undefined || m === undefined || d === undefined) return false;
      const date = new Date(Date.UTC(y, m - 1, d));
      return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
    },
    { message: 'Invalid date' }
  );

export const paymentModeSchema = z.enum(['Cash', 'UPI']);

// Login
export const loginSchema = z.object({
  user_id: z.string().min(1, 'User ID is required'),
  pin: z.string().min(4, 'PIN must be at least 4 characters').max(8, 'PIN must be at most 8 characters'),
});
export type LoginInput = z.infer<typeof loginSchema>;

// Create member
export const createMemberSchema = z.object({
  name: nameSchema,
  phone: phoneSchema,
  plan: planSchema,
  fee: feeSchema,
  start_date: dateSchema,
  paid_now: z.boolean().default(false),
  payment_mode: paymentModeSchema.optional(),
  consent_whatsapp: z.boolean().default(false),
  allow_shared_phone: z.boolean().optional(),
});
export type CreateMemberInput = z.infer<typeof createMemberSchema>;

// Update member
export const updateMemberSchema = z.object({
  member_id: z.string().min(1),
  patch: z.object({
    name: nameSchema.optional(),
    phone: phoneSchema,
    plan: planSchema.optional(),
    fee: feeSchema.optional(),
    expiry_date: dateSchema.optional(),
    payment_status: z.enum(['Pending', 'Paid']).optional(),
  }),
});
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;

// Record payment
export const recordPaymentSchema = z.object({
  member_id: z.string().min(1),
  amount: feeSchema,
  mode: paymentModeSchema,
  payment_ref: z.string().optional(),
});
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;

// Consent
export const consentSchema = z.object({
  member_id: z.string().min(1),
  consent_whatsapp: z.boolean(),
});
export type ConsentInput = z.infer<typeof consentSchema>;

// ============================================================
// Response types
// ============================================================

export interface ApiResponse<T = unknown> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    fields?: Record<string, string>;
  };
  request_id: string;
}

export interface Member {
  member_id: string;
  name: string;
  phone: string | null;
  plan: string;
  plan_months: number;
  fee: number;
  start_date: string;
  expiry_date: string;
  payment_status: 'Pending' | 'Paid';
  last_payment_date: string | null;
  last_reminder_date: string | null;
  last_payment_ref: string | null;
  consent_whatsapp: boolean;
  consent_date: string | null;
  status: 'Active' | 'Expiring' | 'Expired';
}

export interface Payment {
  payment_id: string;
  member_id: string;
  amount: number;
  mode: 'Cash' | 'UPI' | 'Razorpay';
  payment_ref: string;
  paid_on: string;
  recorded_by: string;
  created_at: string;
}

export interface User {
  user_id: string;
  name: string;
  role: 'owner' | 'staff';
  active: boolean;
}

export interface LoginResponse {
  token: string;
  role: 'owner' | 'staff';
  name: string;
  expires_at: number;
}

export interface DashboardSummary {
  total: number;
  active: number;
  expiring: number;
  expired: number;
  pending: number;
  collected_today: number;
  collected_this_month: number;
  collected_last_month: number;
  plan_mix: Record<string, number>;
}

export interface PaymentResponse {
  member_id: string;
  payment_status: 'Paid';
  expiry_date: string;
  receipt_no: string;
  duplicate?: boolean;
}
