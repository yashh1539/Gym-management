# n8n Webhook & API Contract Testing Guide

This guide provides test commands (`curl`) to verify every endpoint and security boundary of the Gym Manager deployment.

---

## 0. Configuration & Environment Setup

Replace these environment variables with your active deployment details:

```bash
export BASE_URL="https://your-n8n-instance.example.com/webhook/gym"
export OWNER_PIN="123456"
export STAFF_PIN="1234"
```

---

## 1. Authentication (W-A)

### 1.1 Valid Owner Login
```bash
curl -i -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "owner", "pin": "'$OWNER_PIN'"}'
```
*Expected:* `200 OK`, JSON body containing `token`, `role: "owner"`, `name: "Raj Sharma"`.

Save the returned token:
```bash
export OWNER_TOKEN="<token_from_login>"
```

### 1.2 Valid Staff Login
```bash
curl -i -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "staff1", "pin": "'$STAFF_PIN'"}'
```
*Expected:* `200 OK`, `role: "staff"`.

```bash
export STAFF_TOKEN="<token_from_staff_login>"
```

### 1.3 Invalid Credentials
```bash
curl -i -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"user_id": "owner", "pin": "999999"}'
```
*Expected:* `401 Unauthorized`.

---

## 2. Members Management (W-B, W-C, W-D)

### 2.1 List All Members
```bash
curl -i -X GET "$BASE_URL/members" \
  -H "Authorization: Bearer $OWNER_TOKEN"
```
*Expected:* `200 OK`, array of member objects with derived `status` (Active/Expiring/Expired).

### 2.2 Create Member (Fresh)
```bash
curl -i -X POST "$BASE_URL/members" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Manish Sharma",
    "phone": "9812345678",
    "plan": "Monthly",
    "fee": 1200,
    "start_date": "2026-12-01",
    "paid_now": true,
    "payment_mode": "Cash",
    "consent_whatsapp": true
  }'
```
*Expected:* `201 Created`, `member_id: "GYM-..."`, `expiry_date: "2027-01-01"`.

### 2.3 Duplicate Phone Rejection (Edge Case 2)
```bash
curl -i -X POST "$BASE_URL/members" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Another Person",
    "phone": "9812345678",
    "plan": "Monthly",
    "fee": 1200,
    "start_date": "2026-12-01",
    "paid_now": false
  }'
```
*Expected:* `409 Conflict`, error code `DUPLICATE_PHONE` with `existing_name`.

### 2.4 Duplicate Phone Override (Shared Phone Allowed)
```bash
curl -i -X POST "$BASE_URL/members" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Another Person",
    "phone": "9812345678",
    "plan": "Monthly",
    "fee": 1200,
    "start_date": "2026-12-01",
    "paid_now": false,
    "allow_shared_phone": true
  }'
```
*Expected:* `201 Created`.

### 2.5 Role Enforcement: Staff attempting to edit Expiry Date
```bash
curl -i -X POST "$BASE_URL/members/update" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "GYM-001",
    "patch": {
      "expiry_date": "2029-01-01"
    }
  }'
```
*Expected:* `403 Forbidden` (Staff cannot modify `expiry_date`).

### 2.6 Owner Updating Expiry Date
```bash
curl -i -X POST "$BASE_URL/members/update" \
  -H "Authorization: Bearer $OWNER_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "GYM-001",
    "patch": {
      "expiry_date": "2027-02-15"
    }
  }'
```
*Expected:* `200 OK`.

---

## 3. Payments & Idempotency (W-E)

### 3.1 Initial Payment Submission
```bash
export PAYMENT_REF="test-uuid-$(date +%s)"

curl -i -X POST "$BASE_URL/payments" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "GYM-001",
    "amount": 1200,
    "mode": "UPI",
    "payment_ref": "'$PAYMENT_REF'"
  }'
```
*Expected:* `200 OK`, `receipt_no: "PAY-..."`, extended `expiry_date`.

### 3.2 Double-tap / Replayed Payment Event (Edge Case 3)
Re-send the exact same command:
```bash
curl -i -X POST "$BASE_URL/payments" \
  -H "Authorization: Bearer $STAFF_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "GYM-001",
    "amount": 1200,
    "mode": "UPI",
    "payment_ref": "'$PAYMENT_REF'"
  }'
```
*Expected:* `200 OK`, `{ duplicate: true, receipt_no: "..." }`. The expiry date is **NOT** extended a second time.

---

## 4. Renewals & Reports (W-F, W-G)

### 4.1 Renewals Due (Next 7 Days)
```bash
curl -i -X GET "$BASE_URL/renewals?days=7" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```
*Expected:* `200 OK`, array of members whose expiry is within 7 days or expired in last 30 days.

### 4.2 Reports Summary as Owner
```bash
curl -i -X GET "$BASE_URL/report/summary" \
  -H "Authorization: Bearer $OWNER_TOKEN"
```
*Expected:* `200 OK`, JSON with `collected_today`, `collected_this_month`, `plan_mix`.

### 4.3 Reports Summary as Staff (Role Check)
```bash
curl -i -X GET "$BASE_URL/report/summary" \
  -H "Authorization: Bearer $STAFF_TOKEN"
```
*Expected:* `403 Forbidden`.

---

## 5. Razorpay Webhook Simulation (W3)

To test the Razorpay webhook, you must sign the raw payload using HMAC-SHA256 with your Razorpay secret.

```bash
export RP_SECRET="gym-razorpay-webhook-secret"
export RAW_BODY='{"event":"payment_link.paid","payload":{"payment_link":{"entity":{"id":"plink_test_001","reference_id":"GYM-001","amount_paid":120000}}}}'

# Generate HMAC signature
export SIG=$(echo -n "$RAW_BODY" | openssl dgst -sha256 -hmac "$RP_SECRET" | awk '{print $2}')

curl -i -X POST "$BASE_URL/razorpay/webhook" \
  -H "Content-Type: application/json" \
  -H "X-Razorpay-Signature: $SIG" \
  -d "$RAW_BODY"
```
*Expected:* `200 OK`, `{"status":"success"}`.

### Forged Signature Rejection:
```bash
curl -i -X POST "$BASE_URL/razorpay/webhook" \
  -H "Content-Type: application/json" \
  -H "X-Razorpay-Signature: invalid_signature" \
  -d "$RAW_BODY"
```
*Expected:* `400 Bad Request`.
