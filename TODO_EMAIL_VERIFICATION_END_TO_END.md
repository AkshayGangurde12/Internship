# TODO: Proper end-to-end Email Verification flow (Frontend ↔ Backend)

## Goal
Make the email verification flow fully correct and debuggable:
Signup → send verification email → click link → VerifyEmailPage validates token → backend marks user verified → redirect to login/dashboard.

---

## 1) Backend fixes (required for correctness)

### 1.1 Token generation & Mongo persistence
- Ensure `/api/auth/send-verification-email`:
  - generates `verificationToken`
  - stores it in `PendingUser.token`
  - stores `expiresAt` (verificationExpiry)

**Status to confirm in code:**
- `generateVerificationToken()` exists.
- `PendingUser.create({ token, expiresAt, verified:false })` exists.

### 1.2 Verification link generation
- Ensure the email link matches backend verification endpoint:
  - link must be: `${FRONTEND_URL}/verify-email/:token`
- Frontend route must match: `/verify-email/:token`

**Status to confirm:**
- backend uses `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`.

### 1.3 Verification API route correctness
- `/api/auth/verify-email/:token` must:
  - look up `PendingUser` by `{ token }`
  - validate expiry using `expiresAt`
  - create/update `VerifiedUser`
  - set verification as complete (`verifiedAt`) and cleanup pending token record

**Status to confirm:**
- `router.get('/verify-email/:token'...)` does PendingUser lookup + expiry check + VerifiedUser.create + PendingUser.deleteOne.

### 1.4 Token invalid/expired diagnostics
- Add/keep structured logs:
  - token received (raw + normalized)
  - pending lookup result (found, expiresAt)
  - expiry comparison (isExpired)

**Status to confirm:**
- code already logs lookup and expiry check.

### 1.5 “verified = true” behavior
Decide on one canonical behavior:
- Option A (recommended): keep `VerifiedUser` separate, and always delete pending after success.
- Option B: also store `verified:true` in `PendingUser`.

**Requirement from prompt:** “update isVerified = true”
- If you need literal `PendingUser.verified`, update it before deleting.

---

## 2) Frontend fixes (required for UI correctness)

### 2.1 VerifyEmailPage.jsx token extraction
- Must read token from params and/or query:
  - prefer `useParams().token`
  - fallback to `?token=`

### 2.2 VerifyEmailPage.jsx backend integration
- Must call:
  - `GET ${BACKEND_BASE}/auth/verify-email/${encodeURIComponent(token)}`
- Must parse JSON reliably:
  - if backend returns JSON, use `res.json()`
  - handle non-JSON bodies gracefully

### 2.3 Loading / success / error UX
- While loading: show “Verifying…”
- On success: show ✅ and redirect after delay
- On failure:
  - show message
  - show error code if present
  - redirect button + optional auto-redirect

**Status to confirm:**
- VerifyEmailPage currently uses `res.text()` + `JSON.parse` fallback.

---

## 3) Debugging improvements

### 3.1 Backend logging
Keep structured logs inside verify-email route:
- received token
- normalized token
- PendingUser lookup result
- expiry check result

### 3.2 MongoDB checks during debugging
Log:
- pending exists
- pending.expiresAt
- pending.verified

### 3.3 Invalid token / expired token response body
Ensure response always includes:
- `success:false`
- `code` in { INVALID_TOKEN, EXPIRED_TOKEN }
- `message` human-readable

---

## 4) Full working flow to validate
1. Signup (Login page “Sign Up”)
2. Backend stores token + expiry in PendingUser
3. Email includes `${FRONTEND_URL}/verify-email/:token`
4. User opens link
5. VerifyEmailPage loads token
6. VerifyEmailPage calls backend verify endpoint
7. Backend validates expiry and marks verification complete
8. Backend removes pending token
9. Backend returns `success:true`
10. VerifyEmailPage redirects to `/login`

---

## 5) Final testing checklist
- Backend running on `http://localhost:5000`
- Frontend running on `http://localhost:5173`
- `FRONTEND_URL` env var set correctly
- `EMAIL_USER` + `EMAIL_PASS` set correctly
- Token exists in MongoDB `pending_users` collection
- Link token in email matches DB token
- Expired token returns `EXPIRED_TOKEN`
- Successful token returns `success:true`
- After success, pending token removed from MongoDB

