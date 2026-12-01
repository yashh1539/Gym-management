# Google Sheets Data Model Specification

The Gym Manager solution uses a single Google Spreadsheet as its operational database. All tabs, headers, and column constraints are defined below.

> [!IMPORTANT]
> All date columns must be formatted as **Plain text** in Google Sheets (`Format -> Number -> Plain text`) to prevent spreadsheet locale corruption. All dates must be ISO format `YYYY-MM-DD`.

---

## Tab 1: `Members` (14 Columns)

Primary member directory. Headers in Row 1:

| # | Column Name | Type | Allowed Values / Constraints | Example |
|---|---|---|---|---|
| 1 | `member_id` | Text (Unique) | `GYM-001`, `GYM-002`, sequential | `GYM-001` |
| 2 | `name` | Text | 2 to 80 chars, trimmed | `Rohit Kumar` |
| 3 | `phone` | Text | `91XXXXXXXXXX` (12 digits) or blank | `919876543210` |
| 4 | `plan` | Text | `Monthly`, `Quarterly`, `Half-yearly`, `Yearly` | `Monthly` |
| 5 | `plan_months`| Integer | 1, 3, 6, 12 | `1` |
| 6 | `fee` | Integer | Whole rupees, 0 to 100000 | `1200` |
| 7 | `start_date` | Text (Date) | `YYYY-MM-DD` in Asia/Kolkata | `2026-12-01` |
| 8 | `expiry_date` | Text (Date) | `YYYY-MM-DD`, month-end safe | `2027-01-01` |
| 9 | `payment_status` | Text | `Paid`, `Pending` | `Paid` |
| 10 | `last_payment_date`| Text (Date) | `YYYY-MM-DD` or blank | `2026-12-01` |
| 11 | `last_reminder_date`| Text (Date) | `YYYY-MM-DD` or blank | `2026-12-28` |
| 12 | `last_payment_ref` | Text | Unique receipt / reference UUID | `manual-7b4bf90a` |
| 13 | `consent_whatsapp` | Text | `Yes`, `No` | `Yes` |
| 14 | `consent_date` | Text (Date) | `YYYY-MM-DD` or blank | `2026-12-01` |

---

## Tab 2: `Payments` (8 Columns)

Append-only ledger of all received payments.

| # | Column Name | Type | Constraints | Example |
|---|---|---|---|---|
| 1 | `payment_id` | Text (Unique) | `PAY-001`, `PAY-002` | `PAY-001` |
| 2 | `member_id` | Text | References `Members.member_id` | `GYM-001` |
| 3 | `amount` | Integer | Rupees | `1200` |
| 4 | `mode` | Text | `Cash`, `UPI`, `Razorpay` | `Cash` |
| 5 | `payment_ref` | Text (Unique) | Idempotency key (UUID or Razorpay ID) | `manual-7b4bf90a...` |
| 6 | `paid_on` | Text (Date) | `YYYY-MM-DD` | `2026-12-01` |
| 7 | `recorded_by` | Text | `owner`, `staff1`, or `razorpay_webhook` | `owner` |
| 8 | `created_at` | Text (ISO) | `YYYY-MM-DDTHH:mm:ss+05:30` | `2026-12-01T10:15:00+05:30` |

---

## Tab 3: `Users` (9 Columns)

Authorized application operators (Owner and Staff).

| # | Column Name | Type | Description | Example |
|---|---|---|---|---|
| 1 | `user_id` | Text (Unique) | Login identifier | `owner` |
| 2 | `name` | Text | Display name | `Raj Sharma` |
| 3 | `role` | Text | `owner` or `staff` | `owner` |
| 4 | `salt` | Text | Per-user cryptographic salt | `a8f3b9c...` |
| 5 | `pin_hash` | Text | SHA256 HMAC of `salt + pin` with server pepper | `3f78...` |
| 6 | `active` | Text | `Yes` or `No` | `Yes` |
| 7 | `session_version` | Integer | Incremented to revoke all active sessions | `1` |
| 8 | `failed_count` | Integer | Failed login attempt counter | `0` |
| 9 | `locked_until` | Text | ISO timestamp if account is locked | `` |

---

## Tab 4: `AuditLog` (7 Columns)

Append-only compliance audit trail.

| # | Column Name | Description | Example |
|---|---|---|---|
| 1 | `ts` | ISO timestamp | `2026-12-01T11:00:00+05:30` |
| 2 | `user_id` | Who made the change | `staff1` |
| 3 | `action` | Action type (`CREATE_MEMBER`, `UPDATE_MEMBER`, etc.) | `UPDATE_MEMBER` |
| 4 | `member_id` | Target member ID | `GYM-001` |
| 5 | `before` | JSON string of prior state | `{"fee": 1000}` |
| 6 | `after` | JSON string of new state | `{"fee": 1200}` |
| 7 | `request_id` | Request UUID from envelope | `4e18b871-...` |

---

## Tab 5: `Settings` (2 Columns)

Key-value store for gym branding and rules:

| Key | Description | Example Value |
|---|---|---|
| `gym_name` | Name displayed in app header and notifications | `Iron Fitness Gym` |
| `remind_days` | Comma-separated days before expiry for WhatsApp alert | `3, 0` |
| `owner_email` | Destination for daily summary and alerts | `owner@ironfitness.in` |
| `freelancer_email` | Destination for workflow failure alerts | `support@freelancer.in` |
| `monthly_fee` | Default Monthly plan fee in rupees | `1200` |
| `quarterly_fee` | Default Quarterly plan fee in rupees | `3000` |
| `half_yearly_fee` | Default Half-yearly plan fee in rupees | `5500` |
| `yearly_fee` | Default Yearly plan fee in rupees | `10000` |

---

## Tab 6: `Dashboard` (Formulas Only)

Google Sheets formulas only. n8n **never** writes to this tab:
- Cell B2: Total Members `=COUNTA(Members!A2:A)`
- Cell B3: Active Members `=COUNTIF(Members!I2:I, "Paid")`
- Cell B4: Total Collected Month `=SUMIFS(Payments!C2:C, Payments!F2:F, ">="&TEXT(TODAY(),"YYYY-MM-01"))`
