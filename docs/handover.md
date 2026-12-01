# Freelancer Client Handover & Maintenance Checklist

This document is for the freelancer delivering the Gym Manager solution to a small gym owner. Follow this step-by-step checklist to transfer complete ownership and ensure smooth operation.

---

## 1. Account Ownership Transfer

The client must own and control all active service accounts:

- [ ] **Google Account:**
  - Create a dedicated Google account for the gym (e.g. `gymname.system@gmail.com`).
  - Transfer Google Sheet ownership to this account.
  - Set permissions to Restricted (sharing link OFF).
- [ ] **n8n Instance:**
  - Transfer admin ownership of the self-hosted server or n8n Cloud instance.
  - Confirm the owner's billing card is connected.
- [ ] **Meta / WhatsApp Cloud API:**
  - Ensure Meta Business Manager is registered under the gym owner's legal entity or phone number.
  - Verify official WhatsApp display name and phone number.
- [ ] **Razorpay Account:**
  - Gym owner's verified business KYC Razorpay account.
  - Set up Webhook URL: `https://<n8n-host>/webhook/gym/razorpay/webhook`.
  - Secret stored in password manager and n8n environment variables.
- [ ] **Frontend Hosting:**
  - Transfer Cloudflare Pages / Vercel project to client's team account.

---

## 2. Secrets & Credential Rotation Protocol

Store all production secrets in a password manager (e.g. Bitwarden/1Password) shared with the gym owner:

| Secret Name | Location | Rotation Procedure |
|---|---|---|
| `HMAC_SECRET` | n8n Env Variable | Update in n8n env. Increment `session_version` in `Users` tab to log out old tokens. |
| `LOGIN_PEPPER` | n8n Env Variable | Update in n8n env. Reset PINs for all users in the `Users` tab. |
| `RAZORPAY_WEBHOOK_SECRET` | n8n & Razorpay Dashboard | Generate new secret in Razorpay -> paste into n8n credential. |
| `WHATSAPP_ACCESS_TOKEN` | n8n Credential | Meta System User permanent access token (never use temporary 24h user token). |

---

## 3. Google Sheet Setup Protocol

1. Create a new Google Spreadsheet named `GymManager_DB`.
2. Create the exact 6 tabs with the exact names:
   - `Members`
   - `Payments`
   - `Users`
   - `AuditLog`
   - `Settings`
   - `Dashboard`
3. Copy headers from `docs/data-model.md` exactly as written.
4. Select all date columns (`start_date`, `expiry_date`, `paid_on`, etc.) and set:
   `Format -> Number -> Plain text`.
5. In `Users` tab, insert the initial owner row:
   `user_id: owner | name: Gym Owner | role: owner | salt: ... | pin_hash: ... | active: Yes | session_version: 1`
6. Share the spreadsheet with the n8n Google Service Account email with **Editor** access.

---

## 4. WhatsApp Template Approval Guide

Submit the following template for approval in Meta WhatsApp Manager:

- **Template Name:** `gym_expiry_reminder`
- **Category:** **Utility** (Crucial: do NOT select Marketing)
- **Language:** English (`en`)
- **Header:** None
- **Body Text:**
  ```text
  Hi {{1}}, your gym membership expires on {{2}}. Please renew at the front desk or via UPI to continue uninterrupted workouts! - Gym Manager
  ```
- **Sample Values:**
  - `{{1}}`: Rohit
  - `{{2}}`: 2026-12-31
- **Buttons:** None (or "Quick Reply": "I have renewed")

> [!NOTE]
> Meta usually approves Utility templates within 15 to 60 minutes.

---

## 5. Troubleshooting Reference Guide

| Symptom | Probable Cause | Corrective Action |
|---|---|---|
| WhatsApp reminders not arriving | Token expired or Meta template rejected | Check WhatsApp System User token in n8n. Verify template status is "Active" in Meta Business Manager. |
| Razorpay payment not updating expiry | Signature mismatch or missing reference_id | Ensure Razorpay Payment Link `reference_id` was set to the member's `GYM-XXX` ID. Verify webhook secret in n8n. |
| App shows 401 on login | Wrong salt/pin hash or account locked | Check `Users` tab in Google Sheet. If `locked_until` has a future timestamp, clear the cell. |
| Google Sheets 429 quota error | Over 300 requests/min to Sheets API | The app has built-in retry backoff. For gyms > 500 members, migrate data layer to PostgreSQL/Supabase. |
