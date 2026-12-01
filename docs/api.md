# Gym Manager API Contract

**Base URL:** `https://<n8n-host>/webhook/gym`  
**Content-Type:** `application/json`  
**Authentication:** `Authorization: Bearer <token>` (except public login and signature-verified Razorpay webhook).

---

## Response Envelope

All API endpoints return a standardized envelope format:

### Success Envelope
```json
{
  "ok": true,
  "data": { ... },
  "request_id": "4e18b871-334d-486d-9db2-5b927514a60c"
}
```

### Error Envelope
```json
{
  "ok": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human readable message describing the error",
    "fields": {
      "phone": "Invalid Indian phone number"
    }
  },
  "request_id": "4e18b871-334d-486d-9db2-5b927514a60c"
}
```

---

## Endpoints

### 1. `POST /auth/login`
- **Auth:** Public
- **Request Body:**
  ```json
  {
    "user_id": "owner",
    "pin": "123456"
  }
  ```
- **Success (200 OK):**
  ```json
  {
    "ok": true,
    "data": {
      "token": "eyJhbGciOi...",
      "role": "owner",
      "name": "Raj Sharma",
      "expires_at": 1733054400
    },
    "request_id": "..."
  }
  ```
- **Errors:** 400 (Validation), 401 (Invalid credentials), 423 (Locked for 15 min after 5 failed attempts).

---

### 2. `GET /members`
- **Auth:** Bearer Token (Owner, Staff)
- **Success (200 OK):**
  ```json
  {
    "ok": true,
    "data": [
      {
        "member_id": "GYM-001",
        "name": "Amit Singh",
        "phone": "919876543210",
        "plan": "Monthly",
        "plan_months": 1,
        "fee": 1200,
        "start_date": "2026-11-01",
        "expiry_date": "2026-12-01",
        "payment_status": "Paid",
        "last_payment_date": "2026-11-01",
        "last_reminder_date": null,
        "last_payment_ref": "manual-seed-001",
        "consent_whatsapp": true,
        "consent_date": "2026-11-01",
        "status": "Active"
      }
    ],
    "request_id": "..."
  }
  ```

---

### 3. `GET /members/one?id=GYM-001`
- **Auth:** Bearer Token (Owner, Staff)
- **Query Params:** `id` (required), `include=payments` (optional)
- **Success (200 OK):** Member object with optional `payments: []` array.
- **Errors:** 404 (Not Found).

---

### 4. `POST /members`
- **Auth:** Bearer Token (Owner, Staff)
- **Request Body:**
  ```json
  {
    "name": "Rohit Kumar",
    "phone": "9000000001",
    "plan": "Monthly",
    "fee": 1200,
    "start_date": "2026-12-01",
    "paid_now": true,
    "payment_mode": "Cash",
    "consent_whatsapp": true,
    "allow_shared_phone": false
  }
  ```
- **Success (201 Created):** Created member object.
- **Errors:** 400 (Validation), 409 (DUPLICATE_PHONE: returns existing member details for confirmation).

---

### 5. `POST /members/update`
- **Auth:** Bearer Token (Owner, Staff)
- **Request Body:**
  ```json
  {
    "member_id": "GYM-001",
    "patch": {
      "name": "Amit Kumar Singh",
      "phone": "9876543210",
      "plan": "Quarterly",
      "fee": 3000
    }
  }
  ```
- **Note:** Staff cannot patch `expiry_date` or `payment_status` directly. Attempting to do so returns `403 FORBIDDEN`.

---

### 6. `POST /payments`
- **Auth:** Bearer Token (Owner, Staff)
- **Request Body:**
  ```json
  {
    "member_id": "GYM-001",
    "amount": 1200,
    "mode": "Cash",
    "payment_ref": "manual-7b4bf90a-1a88-4674-8848-f6ee3f191b70"
  }
  ```
- **Success (200 OK):**
  ```json
  {
    "ok": true,
    "data": {
      "member_id": "GYM-001",
      "payment_status": "Paid",
      "expiry_date": "2027-01-01",
      "receipt_no": "PAY-006",
      "duplicate": false
    },
    "request_id": "..."
  }
  ```
- **Idempotency:** Resubmissions with the same `payment_ref` return the existing receipt with `duplicate: true` without extending expiry twice.

---

### 7. `GET /renewals?days=7`
- **Auth:** Bearer Token (Owner, Staff)
- **Success (200 OK):** Array of members expiring within the specified days or expired within the last 30 days.

---

### 8. `GET /report/summary`
- **Auth:** Bearer Token (Owner ONLY)
- **Success (200 OK):**
  ```json
  {
    "ok": true,
    "data": {
      "total": 120,
      "active": 95,
      "expiring": 8,
      "expired": 17,
      "pending": 5,
      "collected_today": 2400,
      "collected_this_month": 84500,
      "collected_last_month": 92000,
      "plan_mix": {
        "Monthly": 60,
        "Quarterly": 35,
        "Half-yearly": 15,
        "Yearly": 10
      }
    },
    "request_id": "..."
  }
  ```
- **Errors:** 403 Forbidden for Staff users.

---

### 9. `POST /members/consent`
- **Auth:** Bearer Token (Owner, Staff)
- **Request Body:**
  ```json
  {
    "member_id": "GYM-001",
    "consent_whatsapp": false
  }
  ```
- **Success (200 OK):** `{ "ok": true }`.

---

### 10. `POST /razorpay/webhook`
- **Auth:** `X-Razorpay-Signature` HMAC-SHA256 header over RAW body.
- **Event:** `payment_link.paid`.
- **Success (200 OK):** `{ "status": "success" }`.
