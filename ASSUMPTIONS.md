# Assumptions

> Decisions made where the brief was ambiguous. Each is flagged with a rationale.

## Architecture

1. **npm (not pnpm/yarn):** System has npm 11.13.0; using npm for package management.
2. **Static deployment target:** Cloudflare Pages chosen as the documented deploy target (free tier, global CDN, easy setup). Vercel/Netlify also work but deploy docs focus on Cloudflare Pages.
3. **n8n version:** Workflows target n8n v1.x (self-hosted or Cloud). Exact node names may differ in older versions.
4. **Google Sheets API via n8n:** Using n8n's built-in Google Sheets node (OAuth2 or Service Account credential). The app never talks to Sheets directly.

## Authentication

5. **Session token stored in `localStorage`:** Required for PWA persistence across app restarts. Trade-off: a rooted/shared phone can extract the token. Mitigated by 12h expiry and server-side session_version revocation. Documented in README.
6. **PIN minimum length:** 4 digits minimum enforced, 6 recommended for owner (per brief). Stored as salted+peppered HMAC in the Users tab.
7. **Login rate limit:** Implemented via `failed_count` and `locked_until` columns in the Users tab (not n8n static data), because n8n static data is not persistent across restarts in all hosting setups.

## Data

8. **Member ID format:** `GYM-001` through `GYM-999`. The prefix "GYM" is configurable in the Settings tab (`member_id_prefix`). Sequential, computed as max existing + 1.
9. **Phone uniqueness:** Not enforced as a unique constraint. Duplicate phone returns 409 with the existing member's summary. The user can override with `allow_shared_phone: true`. Reminders are deduplicated per phone per day.
10. **Empty phone:** Allowed. Member flagged with empty phone field, excluded from all WhatsApp reminders.
11. **Fee column:** Stored as integer rupees. The UI displays with ₹ symbol. No paisa/decimal support.

## WhatsApp

12. **Template names:** Using `gym_expiry_reminder` for the reminder template and `gym_daily_report` for the optional daily report template. Actual template names depend on what the client creates in the WhatsApp Business Manager. Names are configurable in the Settings tab.
13. **WhatsApp Business Platform (Cloud API):** Not the on-premise API. Uses n8n's WhatsApp Business Cloud node. Requires a Meta Business account, WhatsApp Business API access, and approved templates.
14. **Template category:** Requested as "Utility" (not Marketing). Meta may reclassify. Documented in README with a VERIFY note.

## Razorpay

15. **Payment Links only:** No Payment Gateway integration. Razorpay Payment Links are created manually by the owner/staff outside the app. The `reference_id` field on the payment link must be set to the `member_id`.
16. **Webhook secret:** A single Razorpay webhook secret is used. Configured as an n8n credential/environment variable.

## UI/UX

17. **System font stack:** No web fonts loaded. Using `font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif`. Zero font loading time.
18. **No virtualization initially:** With 100-150 members, the list renders without virtualization. Code is structured to add `@tanstack/react-virtual` if needed (>150 rows).
19. **Chart library:** No chart library. Monthly collections bar chart is hand-rolled SVG (10-15 lines of JSX).
20. **Dark mode:** Defaults to system preference (`prefers-color-scheme`). Manual override stored in `localStorage`.

## Deployment

21. **Single `.env.example`:** All environment variables documented in one file. The app only needs `VITE_API_BASE_URL` and `VITE_API_MODE` (mock/live).
22. **No CI pipeline file:** CI configuration depends on the hosting platform. README documents the build and test commands; the freelancer sets up CI on their chosen platform.

## Legal

23. **Not legal advice:** The DPDP Act notice in README explicitly states that the freelancer should get consent wording reviewed by a legal professional. No legal templates are provided.
