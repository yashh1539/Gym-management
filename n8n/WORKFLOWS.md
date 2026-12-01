# n8n Workflows Specification & Node-by-Node Setup Guide

This document describes all 13 n8n automation workflows designed for the Gym Manager solution. Each workflow operates strictly in the **Asia/Kolkata** timezone and reads/writes from the client's private Google Sheet.

---

## Shared JavaScript Code

Copy and paste these helper functions into any Code node requiring date/phone math:

```javascript
// Add months with month-end safety (31 Jan + 1 month = 28/29 Feb)
function addMonths(isoDate, months) {
  const [y, m, d] = isoDate.split('-').map(Number);
  const total = (m - 1) + months;
  const ny = y + Math.floor(total / 12);
  const nm = total % 12;
  const lastDay = new Date(Date.UTC(ny, nm + 1, 0)).getUTCDate();
  return ny + '-' + String(nm + 1).padStart(2, '0') + '-' + String(Math.min(d, lastDay)).padStart(2, '0');
}

// Today in IST as YYYY-MM-DD
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// Normalize Indian phone: returns '91XXXXXXXXXX' or null
function normPhone(raw) {
  let p = String(raw || '').replace(/\D/g, '');
  if (p.length === 12 && p.startsWith('91')) p = p.slice(2);
  if (p.length === 11 && p.startsWith('0')) p = p.slice(1);
  return /^[6-9]\d{9}$/.test(p) ? '91' + p : null;
}

const PLAN_MONTHS = { 'Monthly': 1, 'Quarterly': 3, 'Half-yearly': 6, 'Yearly': 12 };
```

---

## Workflow Directory

| ID | Name | Trigger | Method & Path | Roles Allowed |
|---|---|---|---|---|
| W0 | Verify Session | Execute Workflow Trigger | Sub-workflow | Internal |
| W-A | User Login | Webhook | POST `/gym/auth/login` | Public |
| W-B | List Members | Webhook | GET `/gym/members` | Owner, Staff |
| W-C | Create Member | Webhook | POST `/gym/members` | Owner, Staff |
| W-D | Update Member | Webhook | POST `/gym/members/update` | Owner, Staff |
| W-E | Record Payment | Webhook | POST `/gym/payments` | Owner, Staff |
| W-F | Renewals Due | Webhook | GET `/gym/renewals?days=7` | Owner, Staff |
| W-G | Report Summary | Webhook | GET `/gym/report/summary` | Owner |
| W-H | Update Consent | Webhook | POST `/gym/members/consent` | Owner, Staff |
| W-I | Error Alerts | Error Trigger | Global Error Handler | Freelancer, Owner |
| W2 | Expiry Reminder | Schedule (09:00 IST) | Cron `0 9 * * *` | WhatsApp Cloud |
| W3 | Razorpay Webhook | Webhook (Raw Body) | POST `/gym/razorpay/webhook` | Signature Verified |
| W4 | Daily Owner Report | Schedule (08:00 IST) | Cron `0 8 * * *` | Email to Owner |

---

## Node-by-Node Setup Instructions

### W0: Verify Session (Sub-workflow)
- **Node 1: Execute Workflow Trigger**: Receives the Authorization header and target required role.
- **Node 2: Code (Decode & Validate Expiry)**: Extracts Bearer token, splits by `.`, decodes payload base64url JSON, verifies unix `exp` > now.
- **Node 3: Crypto (Compute Expected HMAC)**: Generates SHA256 HMAC of payload string using `$env.HMAC_SECRET`.
- **Node 4: Code (Timing Safe Compare)**: Uses `crypto.timingSafeEqual` to prevent timing attacks.
- **Node 5: Google Sheets (Lookup User)**: Fetches row from `Users` tab by `user_id`.
- **Node 6: IF (User Active & Session Version)**: Validates `active === 'Yes'` and stored `session_version === payload.sv`.
- **Node 7: Code (Role Check)**: Checks if role satisfies route requirement (e.g., owner check).

### W-A: POST `/gym/auth/login`
- **Node 1: Webhook**: `POST /gym/auth/login`, CORS allowed origins set to client domain.
- **Node 2: Code**: Validates `user_id` and `pin`.
- **Node 3: Google Sheets**: Lookup `Users` by `user_id`.
- **Node 4: Code**: Verifies `pin_hash` against HMAC-SHA256(`salt + pin`, pepper). Checks `locked_until` (15-min lockout after 5 fails). Mints 12-hour signed session token.
- **Node 5: Respond to Webhook**: Returns `{ ok: true, data: { token, role, name, expires_at } }`.

### W-B: GET `/gym/members`
- **Node 1: Webhook**: `GET /gym/members`.
- **Node 2: Execute Workflow**: Calls W0 for bearer token authentication.
- **Node 3: Google Sheets**: Reads all rows from `Members`.
- **Node 4: Code**: Normalizes date fields, derives `Active`, `Expiring`, or `Expired` status.
- **Node 5: Respond to Webhook**: Returns member list.

### W-C: POST `/gym/members`
- **Node 1: Webhook**: `POST /gym/members`.
- **Node 2: Execute Workflow**: Calls W0.
- **Node 3: Code**: Validates inputs, normalizes phone, computes `expiry_date = addMonths(start_date, plan_months)`.
- **Node 4: Google Sheets**: Reads `Members` to check for duplicate phone.
- **Node 5: Code**: If duplicate and `!allow_shared_phone`, flag error; otherwise calculate next sequential `GYM-XXX` ID.
- **Node 6: IF**: Branches on duplicate error (returns 409) or success.
- **Node 7: Google Sheets**: Appends row to `Members`. If `paid_now` is checked, appends to `Payments` too.
- **Node 8: Respond to Webhook**: Returns 201 with created member data.

### W-D: POST `/gym/members/update`
- **Node 1: Webhook**: `POST /gym/members/update`.
- **Node 2: Execute Workflow**: Calls W0.
- **Node 3: Code**: Verifies staff cannot modify `expiry_date` or `payment_status`.
- **Node 4: Google Sheets**: Look up existing member by `member_id`.
- **Node 5: Google Sheets**: Updates modified fields.
- **Node 6: Google Sheets**: Appends before/after audit log to `AuditLog`.
- **Node 7: Respond to Webhook**: Returns 200.

### W-E: POST `/gym/payments`
- **Node 1: Webhook**: `POST /gym/payments`.
- **Node 2: Execute Workflow**: Calls W0.
- **Node 3: Google Sheets**: Look up member.
- **Node 4: Google Sheets**: Read all rows from `Payments` tab.
- **Node 5: Code**:
  - Idempotency check: if `payment_ref` exists in `Payments`, return existing receipt with `{ duplicate: true }`.
  - First payment rule: if `!member.last_payment_date`, expiry is NOT extended.
  - Renewal rule: `base = expiry_date >= today ? expiry_date : today; new_expiry = addMonths(base, plan_months)`.
- **Node 6: Google Sheets**: Updates member's `payment_status='Paid'`, `expiry_date`, `last_payment_date`, `last_payment_ref`.
- **Node 7: Google Sheets**: Appends record to `Payments`.
- **Node 8: Respond to Webhook**: Returns 200 with receipt number and new expiry date.

### W-F: GET `/gym/renewals`
- **Node 1: Webhook**: `GET /gym/renewals`.
- **Node 2: Execute Workflow**: Calls W0.
- **Node 3: Google Sheets**: Reads all members.
- **Node 4: Code**: Filters members due in next `days` (default 7) plus expired within last 30 days.
- **Node 5: Respond to Webhook**: Returns renewals array.

### W-G: GET `/gym/report/summary`
- **Node 1: Webhook**: `GET /gym/report/summary`.
- **Node 2: Execute Workflow**: Calls W0 with `requiredRole='owner'`.
- **Node 3 & 4: Google Sheets**: Reads `Members` and `Payments`.
- **Node 5: Code**: Aggregates totals, active, expiring, expired, pending, and collections for today / this month / last month.
- **Node 6: Respond to Webhook**: Returns financial summary JSON.

### W-H: POST `/gym/members/consent`
- **Node 1: Webhook**: `POST /gym/members/consent`.
- **Node 2: Execute Workflow**: Calls W0.
- **Node 3: Google Sheets**: Updates `consent_whatsapp` and `consent_date`.
- **Node 4: Google Sheets**: Appends to `AuditLog`.
- **Node 5: Respond to Webhook**: Returns 200.

### W-I: Global Error Trigger
- **Node 1: Error Trigger**: Triggers automatically on any node failure across workflows.
- **Node 2: Code**: Sanitizes error message, masks phone numbers/tokens.
- **Node 3: Email Send**: Alerts freelancer and gym owner with workflow name, failing node, and direct execution link.

### W2: Expiry Reminder (09:00 IST Cron)
- **Node 1: Schedule Trigger**: Every day at `0 9 * * *` Asia/Kolkata.
- **Node 2: Google Sheets**: Reads `Settings` (`remind_days` e.g. `3, 0`).
- **Node 3: Google Sheets**: Reads `Members`.
- **Node 4: Code**: Filters members who have:
  - Valid mobile number
  - `consent_whatsapp === 'Yes'`
  - `last_reminder_date !== today`
  - `days_left` in `remind_days`
  - Deduplicates by phone number per run.
- **Node 5: Split In Batches**: Batch size 1.
- **Node 6: WhatsApp Business Cloud**: Sends template `gym_expiry_reminder` (`{{1}}` Name, `{{2}}` Expiry). `continueOnFail` is set to TRUE.
- **Node 7: Google Sheets**: Updates `last_reminder_date = today`.

### W3: Razorpay Webhook
- **Node 1: Webhook**: `POST /gym/razorpay/webhook`, Raw Body enabled.
- **Node 2: Code**: Validates HMAC-SHA256 signature of RAW body against `$env.RAZORPAY_WEBHOOK_SECRET` with `crypto.timingSafeEqual`.
- **Node 3: IF**: Filters for event `payment_link.paid`. Returns 200 for other events so Razorpay doesn't retry.
- **Node 4: Google Sheets**: Looks up member by `paymentEntity.reference_id`.
- **Node 5: Google Sheets**: Reads `Payments` tab for idempotency.
- **Node 6: Code & Sheets**: Extends membership using same month-end safe rules as W-E.
- **Node 7: Respond to Webhook**: Returns 200.

### W4: Daily Owner Report (08:00 IST Cron)
- **Node 1: Schedule Trigger**: Every day at `0 8 * * *` Asia/Kolkata.
- **Node 2 & 3: Google Sheets**: Reads `Members` and `Payments`.
- **Node 4: Code**: Calculates metrics (active, expiring in 7 days, expired, collections today and this month).
- **Node 5: Email Send**: Dispatches daily executive email summary to owner.
