import { describe, it, expect } from 'vitest';
import {
  addMonths,
  normPhone,
  formatPhone,
  deriveMemberStatus,
  daysDiff,
  isValidDate,
  isStartDateInRange,
  formatRupees,
  PLAN_MONTHS,
} from './date-utils';

describe('addMonths', () => {
  it('adds 1 month to a normal date', () => {
    expect(addMonths('2027-03-15', 1)).toBe('2027-04-15');
  });

  it('handles 31 Jan + 1 month = 28 Feb (non-leap)', () => {
    expect(addMonths('2027-01-31', 1)).toBe('2027-02-28');
  });

  it('handles 31 Jan + 1 month = 29 Feb (leap year)', () => {
    expect(addMonths('2028-01-31', 1)).toBe('2028-02-29');
  });

  it('handles 31 Aug + 6 months = 28 Feb (non-leap)', () => {
    expect(addMonths('2026-08-31', 6)).toBe('2027-02-28');
  });

  it('handles 29 Feb + 12 months = 28 Feb (non-leap)', () => {
    expect(addMonths('2028-02-29', 12)).toBe('2029-02-28');
  });

  it('handles quarterly from Jan 31', () => {
    expect(addMonths('2027-01-31', 3)).toBe('2027-04-30');
  });

  it('handles yearly', () => {
    expect(addMonths('2027-05-15', 12)).toBe('2028-05-15');
  });

  it('handles half-yearly crossing year boundary', () => {
    expect(addMonths('2027-09-30', 6)).toBe('2028-03-30');
  });

  it('handles December + 1 month = January next year', () => {
    expect(addMonths('2027-12-15', 1)).toBe('2028-01-15');
  });

  it('handles all PLAN_MONTHS values', () => {
    const base = '2027-06-15';
    expect(addMonths(base, PLAN_MONTHS['Monthly']!)).toBe('2027-07-15');
    expect(addMonths(base, PLAN_MONTHS['Quarterly']!)).toBe('2027-09-15');
    expect(addMonths(base, PLAN_MONTHS['Half-yearly']!)).toBe('2027-12-15');
    expect(addMonths(base, PLAN_MONTHS['Yearly']!)).toBe('2028-06-15');
  });
});

describe('normPhone', () => {
  it('normalizes a 10-digit number', () => {
    expect(normPhone('9876543210')).toBe('919876543210');
  });

  it('normalizes a 91-prefixed number', () => {
    expect(normPhone('919876543210')).toBe('919876543210');
  });

  it('normalizes a 0-prefixed number', () => {
    expect(normPhone('09876543210')).toBe('919876543210');
  });

  it('strips non-digits', () => {
    expect(normPhone('+91 98765-43210')).toBe('919876543210');
    expect(normPhone('(098) 7654-3210')).toBe('919876543210');
  });

  it('rejects number starting with 0-5', () => {
    expect(normPhone('5876543210')).toBeNull();
    expect(normPhone('1234567890')).toBeNull();
  });

  it('rejects too short', () => {
    expect(normPhone('12345')).toBeNull();
  });

  it('handles null/undefined/empty', () => {
    expect(normPhone(null)).toBeNull();
    expect(normPhone(undefined)).toBeNull();
    expect(normPhone('')).toBeNull();
  });
});

describe('formatPhone', () => {
  it('formats 91XXXXXXXXXX as +91 XXXXX XXXXX', () => {
    expect(formatPhone('919876543210')).toBe('+91 98765 43210');
  });

  it('returns empty string for null/undefined', () => {
    expect(formatPhone(null)).toBe('');
    expect(formatPhone(undefined)).toBe('');
  });
});

describe('deriveMemberStatus', () => {
  const today = '2027-06-15';

  it('returns Active when expiry is 4+ days away', () => {
    expect(deriveMemberStatus('2027-06-20', today)).toBe('Active');
    expect(deriveMemberStatus('2027-07-15', today)).toBe('Active');
  });

  it('returns Expiring when expiry is 0-3 days away', () => {
    expect(deriveMemberStatus('2027-06-15', today)).toBe('Expiring'); // today
    expect(deriveMemberStatus('2027-06-16', today)).toBe('Expiring'); // +1
    expect(deriveMemberStatus('2027-06-18', today)).toBe('Expiring'); // +3
  });

  it('returns Expired when expiry is in the past', () => {
    expect(deriveMemberStatus('2027-06-14', today)).toBe('Expired');
    expect(deriveMemberStatus('2027-01-01', today)).toBe('Expired');
  });
});

describe('daysDiff', () => {
  it('calculates positive difference', () => {
    expect(daysDiff('2027-01-01', '2027-01-10')).toBe(9);
  });

  it('calculates negative difference', () => {
    expect(daysDiff('2027-01-10', '2027-01-01')).toBe(-9);
  });

  it('returns 0 for same date', () => {
    expect(daysDiff('2027-06-15', '2027-06-15')).toBe(0);
  });
});

describe('isValidDate', () => {
  it('accepts valid dates', () => {
    expect(isValidDate('2027-01-15')).toBe(true);
    expect(isValidDate('2028-02-29')).toBe(true); // leap year
  });

  it('rejects invalid dates', () => {
    expect(isValidDate('2027-02-29')).toBe(false); // not leap year
    expect(isValidDate('2027-13-01')).toBe(false);
    expect(isValidDate('not-a-date')).toBe(false);
    expect(isValidDate('2027/01/15')).toBe(false);
  });
});

describe('isStartDateInRange', () => {
  it('accepts dates within 366 days', () => {
    expect(isStartDateInRange('2027-06-15', '2027-06-15')).toBe(true);
    expect(isStartDateInRange('2027-01-01', '2027-06-15')).toBe(true);
  });

  it('rejects dates beyond 366 days', () => {
    expect(isStartDateInRange('2025-01-01', '2027-06-15')).toBe(false);
    expect(isStartDateInRange('2029-01-01', '2027-06-15')).toBe(false);
  });
});

describe('formatRupees', () => {
  it('formats with Indian locale', () => {
    expect(formatRupees(1200)).toBe('₹1,200');
    expect(formatRupees(0)).toBe('₹0');
  });
});
