# Comprehensive Quality Assurance & Test Plan

This document details the complete testing strategy, automation suites, edge case matrix, and deployment acceptance criteria.

---

## 1. Test Matrix & Viewports

Every core flow is tested across the mandatory 9 viewport profiles:

| Profile | Viewport (WxH) | Target Device Class | Assertions |
|---|---|---|---|
| Small Android | 320 x 568 | Budget Android / small screen | `scrollWidth <= clientWidth`, min touch >= 44px |
| Common Android | 360 x 800 | Standard Android phone | Fluid layout, no text clipping |
| iPhone SE | 375 x 667 | Compact iOS | Safe area padding, input font >= 16px (no zoom) |
| iPhone 14/15 | 390 x 844 | Dynamic island / notch iOS | `env(safe-area-inset-top/bottom)` respected |
| Large Phone | 430 x 932 | iPhone Pro Max / Pixel XL | Multi-column metrics on Home |
| Landscape Phone | 844 x 390 | Landscape orientation | Fixed tab bar stays reachable, modal fits screen |
| Tablet Portrait | 768 x 1024 | iPad / Galaxy Tab | Fluid grid cards, no excessive whitespace |
| Tablet Landscape| 1024 x 768 | Desktop/tablet breakpoint | Sidebar navigation activates (replaces bottom bar) |
| Desktop | 1280 x 800 | Laptop / PC front desk | Master-detail view, two-column layout |

---

## 2. Automated Test Suites

### 2.1 Unit Tests (`npm test`)
- Framework: **Vitest** + **jsdom** + **Testing Library**.
- Target Files:
  - `src/lib/date-utils.test.ts`: Month-end safe math, phone normalization, IST date strings, days diff.
  - `src/lib/edge-cases.test.ts`: Automated tests for all 14 mission-critical edge cases.
- Execution:
  ```bash
  cd app
  npm test
  ```

### 2.2 End-to-End Tests (`npm run test:e2e`)
- Framework: **Playwright**.
- Core User Journeys Tested:
  1. Staff logs in with User ID and PIN.
  2. Search for member with partial name or phone number.
  3. Filter chips toggle between All, Active, Expiring, Expired, Pending, and No Phone.
  4. Add new member with plan selection, auto-filled fees, and WhatsApp consent.
  5. Duplicate phone triggers conflict modal with override option.
  6. Record payment via Cash/UPI with idempotent submission and receipt preview.
  7. Role-based gating: Staff cannot access `/reports` or `/settings`.

---

## 3. Edge Case Verification Matrix

| # | Edge Case | Automated Test Status | Behavior Under Test |
|---|---|---|---|
| 1 | 31 Jan + 1m = 28 Feb (29 in leap) | PASS (`edge-cases.test.ts`) | Month-end clamping prevents invalid dates (e.g. Feb 31). |
| 2 | Duplicate phone number | PASS (`edge-cases.test.ts`) | Returns 409 Conflict. Override flag `allow_shared_phone` works. |
| 3 | Double payment event | PASS (`edge-cases.test.ts`) | `payment_ref` idempotency ensures expiry extended only once. |
| 4 | Expired member renewal | PASS (`edge-cases.test.ts`) | If expired, new expiry = `today + plan_months` (not old expiry). |
| 5 | Empty/invalid phone | PASS (`edge-cases.test.ts`) | Empty phone allowed (flagged `no_phone`), invalid numbers rejected. |
| 6 | First payment after creation | PASS (`edge-cases.test.ts`) | Initial payment marks status Paid without double-extending expiry. |
| 7 | Payment for unknown member | PASS (`edge-cases.test.ts`) | Returns clean 404, workflow logs without crashing. |
| 8 | Plan change mid-membership | PASS (`edge-cases.test.ts`) | Updates `plan_months` for future renewal; current expiry untouched. |
| 9 | WhatsApp consent requirement | PASS (`edge-cases.test.ts`) | Members with `consent_whatsapp: false` are excluded from reminders. |
| 10| Timezone Asia/Kolkata | PASS (`edge-cases.test.ts`) | All `today` values derived from `Asia/Kolkata` clock. |
| 11| Sheets API rate limits | Handled in `api-client.ts` | Exponential backoff (retries: 2) on GETs; 503 error toast on failure. |
| 12| Token expired mid-form | Handled in `api-client.ts` | Event `auth:expired` triggers re-auth while keeping local draft. |
| 13| Offline during write | Handled in UI | Offline banner shown; submit buttons disabled with clear message. |
| 14| Time near midnight IST | Handled in `date-utils.ts` | ISO string generated strictly in Indian Standard Time. |

---

## 4. Lighthouse Performance & Accessibility Thresholds

- **Performance:** >= 90 (Mobile, throttled 4x CPU slowdown, Slow 4G).
- **Accessibility:** >= 95 (WCAG 2.1 AA compliant color contrast, semantic HTML, `aria-live` toasts, 44px min touch targets).
- **Best Practices:** >= 95.
- **PWA:** Installable manifest, service worker active with offline caching.
