import { http, HttpResponse, delay } from 'msw';
import { mockMembers, mockPayments, mockUsers, getMockDashboardSummary } from './fixtures';
import { normPhone, addMonths, PLAN_MONTHS, todayIST, deriveMemberStatus, daysDiff } from '@/lib/date-utils';
import type { Member } from '@/lib/schemas';

// Simulate n8n latency (Sheets API is 1-2s)
const API_DELAY = 300;

function ok<T>(data: T, status = 200) {
  return HttpResponse.json(
    { ok: true, data, request_id: crypto.randomUUID() },
    { status },
  );
}

function err(status: number, code: string, message: string, fields?: Record<string, string>) {
  return HttpResponse.json(
    { ok: false, error: { code, message, fields }, request_id: crypto.randomUUID() },
    { status },
  );
}

// In-memory state for the mock
let members = [...mockMembers];
let payments = [...mockPayments];
let nextId = members.length + 1;

// Simple token simulation
const MOCK_TOKEN_OWNER = 'mock-token-owner-v1';
const MOCK_TOKEN_STAFF = 'mock-token-staff-v1';

function checkAuth(request: Request): { uid: string; role: 'owner' | 'staff' } | null {
  const auth = request.headers.get('Authorization');
  if (!auth) return null;
  const token = auth.replace('Bearer ', '');
  if (token === MOCK_TOKEN_OWNER) return { uid: 'owner', role: 'owner' };
  if (token === MOCK_TOKEN_STAFF) return { uid: 'staff1', role: 'staff' };
  return null;
}

export const handlers = [
  // ============================================================
  // W-A: Login
  // ============================================================
  http.post('*/auth/login', async ({ request }) => {
    await delay(API_DELAY);
    const body = (await request.json()) as { user_id: string; pin: string };

    if (!body.user_id || !body.pin) {
      return err(400, 'VALIDATION_ERROR', 'User ID and PIN are required');
    }

    const user = mockUsers.find((u) => u.user_id === body.user_id);
    if (!user || user.pin !== body.pin || !user.active) {
      return err(401, 'INVALID_CREDENTIALS', 'Invalid User ID or PIN');
    }

    // Check lockout
    if (user.locked_until && new Date(user.locked_until) > new Date()) {
      return err(423, 'ACCOUNT_LOCKED', 'Account locked. Try again in 15 minutes.');
    }

    const token = user.role === 'owner' ? MOCK_TOKEN_OWNER : MOCK_TOKEN_STAFF;
    const expiresAt = Math.floor(Date.now() / 1000) + 12 * 3600;

    return ok({ token, role: user.role, name: user.name, expires_at: expiresAt });
  }),

  // ============================================================
  // W-B: Get Members
  // ============================================================
  http.get('*/members', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    // Don't include the one?id= route
    const url = new URL(request.url);
    if (url.pathname.includes('/members/one')) return undefined;

    const today = todayIST();
    const result = members.map((m) => ({
      ...m,
      status: deriveMemberStatus(m.expiry_date, today),
    }));

    return ok(result);
  }),

  // ============================================================
  // W-B: Get single member
  // ============================================================
  http.get('*/members/one', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    const url = new URL(request.url);
    const id = url.searchParams.get('id');
    const includePayments = url.searchParams.get('include') === 'payments';

    const member = members.find((m) => m.member_id === id);
    if (!member) return err(404, 'NOT_FOUND', 'Member not found');

    const today = todayIST();
    const result = { ...member, status: deriveMemberStatus(member.expiry_date, today) };

    if (includePayments) {
      const memberPayments = payments.filter((p) => p.member_id === id);
      return ok({ ...result, payments: memberPayments });
    }

    return ok(result);
  }),

  // ============================================================
  // W-C: Create Member
  // ============================================================
  http.post('*/members', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    // Don't handle /members/update or /members/consent
    const url = new URL(request.url);
    if (url.pathname.includes('/update') || url.pathname.includes('/consent')) return undefined;

    const body = (await request.json()) as Record<string, unknown>;

    // Validate
    const name = String(body.name || '').trim();
    if (name.length < 2 || name.length > 80) {
      return err(400, 'VALIDATION_ERROR', 'Invalid name', { name: 'Name must be 2-80 characters' });
    }

    const plan = String(body.plan || '');
    const planMonths = PLAN_MONTHS[plan];
    if (!planMonths) {
      return err(400, 'VALIDATION_ERROR', 'Invalid plan', { plan: 'Must be Monthly, Quarterly, Half-yearly, or Yearly' });
    }

    const fee = Number(body.fee);
    if (!Number.isInteger(fee) || fee < 0 || fee > 100000) {
      return err(400, 'VALIDATION_ERROR', 'Invalid fee', { fee: 'Must be 0-100000' });
    }

    const startDate = String(body.start_date || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate)) {
      return err(400, 'VALIDATION_ERROR', 'Invalid start date', { start_date: 'Must be YYYY-MM-DD' });
    }

    // Phone normalization and duplicate check
    let phone: string | null = null;
    if (body.phone) {
      phone = normPhone(String(body.phone));
      if (!phone) {
        return err(400, 'VALIDATION_ERROR', 'Invalid phone', { phone: 'Invalid Indian phone number' });
      }

      if (!body.allow_shared_phone) {
        const existing = members.find((m) => m.phone === phone);
        if (existing) {
          return err(409, 'DUPLICATE_PHONE', `Phone already registered to ${existing.name}`, {
            existing_member_id: existing.member_id,
            existing_name: existing.name,
          });
        }
      }
    }

    const expiryDate = addMonths(startDate, planMonths);
    const memberId = `GYM-${String(nextId).padStart(3, '0')}`;
    nextId++;

    const today = todayIST();
    const newMember: Member = {
      member_id: memberId,
      name,
      phone,
      plan,
      plan_months: planMonths,
      fee,
      start_date: startDate,
      expiry_date: expiryDate,
      payment_status: body.paid_now ? 'Paid' : 'Pending',
      last_payment_date: body.paid_now ? today : null,
      last_reminder_date: null,
      last_payment_ref: body.paid_now ? `manual-${crypto.randomUUID()}` : null,
      consent_whatsapp: !!body.consent_whatsapp,
      consent_date: body.consent_whatsapp ? today : null,
      status: deriveMemberStatus(expiryDate, today),
    };

    members.push(newMember);

    if (body.paid_now) {
      payments.push({
        payment_id: `PAY-${String(payments.length + 1).padStart(3, '0')}`,
        member_id: memberId,
        amount: fee,
        mode: (body.payment_mode as 'Cash' | 'UPI') || 'Cash',
        payment_ref: newMember.last_payment_ref!,
        paid_on: today,
        recorded_by: auth.uid,
        created_at: new Date().toISOString(),
      });
    }

    return ok(newMember, 201);
  }),

  // ============================================================
  // W-D: Update Member
  // ============================================================
  http.post('*/members/update', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    const body = (await request.json()) as { member_id: string; patch: Record<string, unknown> };
    const idx = members.findIndex((m) => m.member_id === body.member_id);
    if (idx === -1) return err(404, 'NOT_FOUND', 'Member not found');

    const member = members[idx]!;
    const patch = body.patch || {};

    // Staff cannot change expiry_date or payment_status
    if (auth.role === 'staff' && (patch.expiry_date || patch.payment_status)) {
      return err(403, 'FORBIDDEN', 'Staff cannot modify expiry date or payment status');
    }

    // Apply patch
    if (patch.name) member.name = String(patch.name).trim();
    if (patch.plan) {
      member.plan = String(patch.plan);
      member.plan_months = PLAN_MONTHS[member.plan] || 1;
    }
    if (patch.fee !== undefined) member.fee = Number(patch.fee);
    if (patch.expiry_date) member.expiry_date = String(patch.expiry_date);
    if (patch.payment_status) member.payment_status = String(patch.payment_status) as 'Pending' | 'Paid';

    if (patch.phone !== undefined) {
      if (patch.phone) {
        const normalized = normPhone(String(patch.phone));
        if (!normalized) return err(400, 'VALIDATION_ERROR', 'Invalid phone', { phone: 'Invalid Indian phone number' });
        const dup = members.find((m) => m.phone === normalized && m.member_id !== member.member_id);
        if (dup) return err(409, 'DUPLICATE_PHONE', `Phone already registered to ${dup.name}`);
        member.phone = normalized;
      } else {
        member.phone = null;
      }
    }

    const today = todayIST();
    member.status = deriveMemberStatus(member.expiry_date, today);
    members[idx] = member;

    return ok(member);
  }),

  // ============================================================
  // W-E: Record Payment
  // ============================================================
  http.post('*/payments', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    const body = (await request.json()) as {
      member_id: string;
      amount: number;
      mode: 'Cash' | 'UPI';
      payment_ref?: string;
    };

    const member = members.find((m) => m.member_id === body.member_id);
    if (!member) return err(404, 'NOT_FOUND', 'Member not found');

    // Idempotency check on payment_ref
    if (body.payment_ref) {
      const existing = payments.find((p) => p.payment_ref === body.payment_ref);
      if (existing) {
        return ok({
          member_id: member.member_id,
          payment_status: member.payment_status,
          expiry_date: member.expiry_date,
          receipt_no: existing.payment_id,
          duplicate: true,
        });
      }
    }

    const today = todayIST();
    const isFirstPayment = !member.last_payment_date;

    if (!isFirstPayment) {
      // Compute new expiry
      const base = member.expiry_date >= today ? member.expiry_date : today;
      member.expiry_date = addMonths(base, member.plan_months);
    }

    member.payment_status = 'Paid';
    member.last_payment_date = today;
    const paymentRef = body.payment_ref || `manual-${crypto.randomUUID()}`;
    member.last_payment_ref = paymentRef;
    member.status = deriveMemberStatus(member.expiry_date, today);

    const paymentId = `PAY-${String(payments.length + 1).padStart(3, '0')}`;
    payments.push({
      payment_id: paymentId,
      member_id: member.member_id,
      amount: body.amount,
      mode: body.mode,
      payment_ref: paymentRef,
      paid_on: today,
      recorded_by: auth.uid,
      created_at: new Date().toISOString(),
    });

    return ok({
      member_id: member.member_id,
      payment_status: 'Paid' as const,
      expiry_date: member.expiry_date,
      receipt_no: paymentId,
    });
  }),

  // ============================================================
  // W-F: Renewals
  // ============================================================
  http.get('*/renewals', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    const url = new URL(request.url);
    const days = Number(url.searchParams.get('days') || 7);
    const today = todayIST();

    const result = members
      .map((m) => ({ ...m, status: deriveMemberStatus(m.expiry_date, today) }))
      .filter((m) => {
        const diff = daysDiff(today, m.expiry_date);
        // Due within X days OR expired within last 30 days
        return (diff >= 0 && diff <= days) || (diff < 0 && diff >= -30);
      })
      .sort((a, b) => a.expiry_date.localeCompare(b.expiry_date));

    return ok(result);
  }),

  // ============================================================
  // W-G: Report Summary (owner only)
  // ============================================================
  http.get('*/report/summary', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');
    if (auth.role !== 'owner') return err(403, 'FORBIDDEN', 'Owner only');

    return ok(getMockDashboardSummary());
  }),

  // ============================================================
  // W-H: Consent
  // ============================================================
  http.post('*/members/consent', async ({ request }) => {
    await delay(API_DELAY);
    const auth = checkAuth(request);
    if (!auth) return err(401, 'UNAUTHENTICATED', 'Invalid or expired token');

    const body = (await request.json()) as { member_id: string; consent_whatsapp: boolean };
    const member = members.find((m) => m.member_id === body.member_id);
    if (!member) return err(404, 'NOT_FOUND', 'Member not found');

    member.consent_whatsapp = body.consent_whatsapp;
    member.consent_date = todayIST();

    return ok({ ok: true });
  }),
];
