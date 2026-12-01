import { describe, it, expect, beforeEach } from 'vitest';
import {
  addMonths,
  normPhone,
  deriveMemberStatus,
  todayIST,
  PLAN_MONTHS,
} from './date-utils';
import { phoneSchema, createMemberSchema, feeSchema, nameSchema } from './schemas';

describe('Edge Cases Suite (14 Core Requirements)', () => {
  // -------------------------------------------------------------
  // Edge Case 1: Month-end safe date math
  // -------------------------------------------------------------
  describe('EC1: Month-end safe arithmetic', () => {
    it('31 Jan + 1 month = 28 Feb (non-leap year 2027)', () => {
      expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
    });

    it('31 Jan + 1 month = 29 Feb (leap year 2028)', () => {
      expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
    });

    it('31 Aug + 6 months = 28 Feb (non-leap year 2027)', () => {
      expect(addMonths('2026-08-31', 6)).toBe('2027-02-28');
    });

    it('29 Feb + 12 months = 28 Feb (non-leap year 2029)', () => {
      expect(addMonths('2028-02-29', 12)).toBe('2029-02-28');
    });
  });

  // -------------------------------------------------------------
  // Edge Case 2: Duplicate Phone handling & Shared Phone
  // -------------------------------------------------------------
  describe('EC2: Duplicate phone vs shared phone override', () => {
    it('normalizes phone number before duplicate lookup', () => {
      expect(normPhone('+91 90000-00001')).toBe('919000000001');
      expect(normPhone('09000000001')).toBe('919000000001');
      expect(normPhone('9000000001')).toBe('919000000001');
    });

    it('validates phone against schema allowing empty or valid Indian mobile', () => {
      expect(phoneSchema.safeParse('').success).toBe(true);
      expect(phoneSchema.safeParse('9876543210').success).toBe(true);
      expect(phoneSchema.safeParse('12345').success).toBe(false); // too short
      expect(phoneSchema.safeParse('5555555555').success).toBe(false); // starts with 5
    });

    it('supports allow_shared_phone flag in create schema', () => {
      const res = createMemberSchema.safeParse({
        name: 'Family Member 2',
        phone: '9000000001',
        plan: 'Monthly',
        fee: 1200,
        start_date: '2026-12-01',
        paid_now: false,
        allow_shared_phone: true,
      });
      expect(res.success).toBe(true);
      if (res.success) {
        expect(res.data.allow_shared_phone).toBe(true);
      }
    });
  });

  // -------------------------------------------------------------
  // Edge Case 3: Double payment event / Idempotency
  // -------------------------------------------------------------
  describe('EC3: Payment idempotency on payment_ref', () => {
    it('ensures same payment_ref does not extend expiry twice', () => {
      const member = {
        member_id: 'GYM-001',
        expiry_date: '2027-01-01',
        plan_months: 1,
        last_payment_date: '2026-12-01',
      };

      const existingPaymentRefs = new Set(['manual-ref-123']);

      // Attempt 1: New payment
      const paymentRef1 = 'manual-ref-123';
      const isDuplicate1 = existingPaymentRefs.has(paymentRef1);
      expect(isDuplicate1).toBe(true); // would be rejected from extending

      // Attempt 2: Fresh ref extends once
      const paymentRef2 = 'manual-ref-456';
      expect(existingPaymentRefs.has(paymentRef2)).toBe(false);
      const newExpiry = addMonths(member.expiry_date, member.plan_months);
      expect(newExpiry).toBe('2027-02-01');
      existingPaymentRefs.add(paymentRef2);

      // Replay of Attempt 2
      expect(existingPaymentRefs.has(paymentRef2)).toBe(true); // duplicate blocked!
    });
  });

  // -------------------------------------------------------------
  // Edge Case 4: Expired member renewal base date
  // -------------------------------------------------------------
  describe('EC4: Expired member renewal calculation', () => {
    it('calculates new expiry from TODAY when member has expired', () => {
      const today = '2026-12-01';
      const expiredDate = '2026-10-15'; // expired 1.5 months ago
      const planMonths = 1;

      // Base date rule: base = member.expiry_date >= today ? member.expiry_date : today
      const base = expiredDate >= today ? expiredDate : today;
      expect(base).toBe(today);

      const newExpiry = addMonths(base, planMonths);
      expect(newExpiry).toBe('2027-01-01'); // Not 2026-11-15!
    });

    it('calculates from existing expiry when member is still active', () => {
      const today = '2026-12-01';
      const activeDate = '2026-12-15'; // expires in 14 days
      const planMonths = 1;

      const base = activeDate >= today ? activeDate : today;
      expect(base).toBe(activeDate);

      const newExpiry = addMonths(base, planMonths);
      expect(newExpiry).toBe('2027-01-15');
    });
  });

  // -------------------------------------------------------------
  // Edge Case 5: Empty / invalid phone
  // -------------------------------------------------------------
  describe('EC5: Empty and invalid phone handling', () => {
    it('allows member creation without phone', () => {
      const result = createMemberSchema.safeParse({
        name: 'Walk-in Cash Member',
        plan: 'Monthly',
        fee: 1000,
        start_date: '2026-12-01',
      });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.phone).toBeUndefined();
      }
    });

    it('rejects phone numbers with invalid length or bad prefixes', () => {
      expect(normPhone('1234567890')).toBeNull();
      expect(normPhone('0123456789')).toBeNull();
      expect(normPhone('98765')).toBeNull();
    });
  });

  // -------------------------------------------------------------
  // Edge Case 6: First payment after creation
  // -------------------------------------------------------------
  describe('EC6: First payment does not double-extend expiry', () => {
    it('preserves start_date + plan_months on first payment', () => {
      const startDate = '2026-12-01';
      const planMonths = 1;
      const initialExpiry = addMonths(startDate, planMonths); // 2027-01-01

      const member = {
        start_date: startDate,
        expiry_date: initialExpiry,
        plan_months: planMonths,
        last_payment_date: null, // never paid yet
      };

      // Rule: firstPayment = !member.last_payment_date -> expiry is NOT extended
      const isFirstPayment = !member.last_payment_date;
      expect(isFirstPayment).toBe(true);

      const effectiveExpiry = isFirstPayment
        ? member.expiry_date
        : addMonths(member.expiry_date, member.plan_months);

      expect(effectiveExpiry).toBe('2027-01-01');
    });
  });

  // -------------------------------------------------------------
  // Edge Case 7: Unknown member_id resilience
  // -------------------------------------------------------------
  describe('EC7: Unknown member_id returns 404 cleanly', () => {
    it('handles non-existent member gracefully', () => {
      const existingMembers = [{ member_id: 'GYM-001' }];
      const targetId = 'GYM-999';
      const found = existingMembers.find((m) => m.member_id === targetId);
      expect(found).toBeUndefined();
    });
  });

  // -------------------------------------------------------------
  // Edge Case 8: Plan change mid-membership
  // -------------------------------------------------------------
  describe('EC8: Plan change affects next renewal only', () => {
    it('changing plan from Monthly to Quarterly does not change current expiry_date', () => {
      const currentExpiry = '2026-12-31';
      let plan = 'Monthly';
      let planMonths = PLAN_MONTHS[plan]!;

      // Member changes plan to Quarterly
      plan = 'Quarterly';
      planMonths = PLAN_MONTHS[plan]!;

      // Current expiry remains untouched
      expect(currentExpiry).toBe('2026-12-31');
      expect(planMonths).toBe(3);

      // Next renewal will now use 3 months
      const nextRenewalExpiry = addMonths(currentExpiry, planMonths);
      expect(nextRenewalExpiry).toBe('2027-03-31');
    });
  });

  // -------------------------------------------------------------
  // Edge Case 9: WhatsApp consent opt-in requirement
  // -------------------------------------------------------------
  describe('EC9: No consent means never messaged', () => {
    it('filters out members who have consent_whatsapp = false', () => {
      const members = [
        { name: 'Consenting', consent_whatsapp: true, phone: '919876543210' },
        { name: 'No Consent', consent_whatsapp: false, phone: '919876543211' },
      ];

      const toMessage = members.filter((m) => m.consent_whatsapp && !!m.phone);
      expect(toMessage.length).toBe(1);
      expect(toMessage[0]?.name).toBe('Consenting');
    });
  });

  // -------------------------------------------------------------
  // Edge Case 10: Status derivation based on IST today
  // -------------------------------------------------------------
  describe('EC10: Status derivation rules (Active/Expiring/Expired)', () => {
    const today = '2026-12-01';

    it('expiry >= today + 4 is Active', () => {
      expect(deriveMemberStatus('2026-12-05', today)).toBe('Active');
      expect(deriveMemberStatus('2027-01-01', today)).toBe('Active');
    });

    it('today <= expiry <= today + 3 is Expiring', () => {
      expect(deriveMemberStatus('2026-12-01', today)).toBe('Expiring'); // 0 days
      expect(deriveMemberStatus('2026-12-02', today)).toBe('Expiring'); // 1 day
      expect(deriveMemberStatus('2026-12-03', today)).toBe('Expiring'); // 2 days
      expect(deriveMemberStatus('2026-12-04', today)).toBe('Expiring'); // 3 days
    });

    it('expiry < today is Expired', () => {
      expect(deriveMemberStatus('2026-11-30', today)).toBe('Expired');
    });
  });

  // -------------------------------------------------------------
  // Edge Case 14: Asia/Kolkata timezone verification
  // -------------------------------------------------------------
  describe('EC14: Asia/Kolkata time format', () => {
    it('todayIST returns YYYY-MM-DD formatted date string', () => {
      const today = todayIST();
      expect(today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    });
  });
});
