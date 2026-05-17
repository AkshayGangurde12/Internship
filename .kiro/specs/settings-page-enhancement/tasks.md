# Settings Page Enhancement — Tasks

## Task 1: Extend VerifiedUser model with settings fields
- Add phone, logoUrl, razorpayKeyId, razorpaySecret, apiKeys[], domainWhitelist[], adPricing{}, slotAvailability, autoAdExpiry, notificationPrefs{}, twoFactorEnabled, loginSessions[], analyticsPrefs{} to VerifiedUserSchema in backend/models/User.js

## Task 2: Create backend settings routes
- Create backend/routes/settings.js with requireAuth middleware
- GET /api/settings/profile — return user profile fields
- PUT /api/settings/profile — update name, phone, logoUrl, password
- GET /api/settings/payment — return razorpayKeyId, masked secret, mock transactions
- PUT /api/settings/payment — update razorpayKeyId and razorpaySecret
- POST /api/settings/api-keys — generate new API key (bp_ + 16 random bytes hex)
- DELETE /api/settings/api-keys/:id — remove API key by id
- PUT /api/settings/domain-whitelist — replace domain whitelist array
- GET /api/settings/ad-settings — return adPricing, slotAvailability, autoAdExpiry
- PUT /api/settings/ad-settings — update ad settings
- GET /api/settings/notifications — return notificationPrefs
- PUT /api/settings/notifications — update notificationPrefs
- GET /api/settings/security — return twoFactorEnabled, loginSessions
- PUT /api/settings/security/2fa — toggle twoFactorEnabled
- DELETE /api/settings/security/sessions/:sessionId — revoke session
- GET /api/settings/analytics-prefs — return analyticsPrefs
- PUT /api/settings/analytics-prefs — update analyticsPrefs

## Task 3: Register settings routes in server.js
- Add: app.use('/api/settings', require('./routes/settings'));

## Task 4: Build Setting1.jsx — layout shell + sidebar + toast
- Left sidebar with 7 nav items (icons + labels), orange active state
- Right content panel that renders the active section
- ToastNotification component (fixed top-right, success=green, error=red, 3s auto-dismiss)
- useState for activeSection, toast, loading

## Task 5: Profile Settings section
- Fields: name, email, phone, company logo upload (file → base64 preview), current/new/confirm password
- Logo preview circle (shows uploaded image or default icon)
- Save button calls PUT /api/settings/profile
- Validation: email format, passwords match, non-empty required fields

## Task 6: Payment Settings section
- Razorpay Key ID input (text)
- Razorpay Secret input (password, with show/hide toggle)
- Payment status badge (green Active / gray Inactive)
- Transaction history table: date, description, amount, status badge
- Save button calls PUT /api/settings/payment

## Task 7: API & Integration section
- API keys list with key (masked), label, created date, last used, revoke button
- Generate New Key button → POST /api/settings/api-keys
- Domain whitelist: tag-style input (add domain, remove with ×)
- Widget embed code textarea (read-only, auto-generated)
- Copy embed code button with clipboard API

## Task 8: Advertisement Settings section
- Daily price input (number, INR)
- Weekly price input (number, INR)
- Monthly price input (number, INR)
- Slot Availability toggle
- Auto Ad Expiry toggle
- Save button calls PUT /api/settings/ad-settings

## Task 9: Notification Settings section
- Four toggle rows: Email Notifications, Payment Alerts, Ad Expiry Reminders, Booking Confirmations
- Each toggle uses the orange custom toggle switch pattern
- Save button calls PUT /api/settings/notifications

## Task 10: Security Settings section
- 2FA toggle with description
- Active sessions table: device, IP, login time, Revoke button
- Device history list (last 5 devices)
- Current JWT info card: issued-at, expiry
- Revoke session calls DELETE /api/settings/security/sessions/:id

## Task 11: Analytics Preferences section
- Four toggles: Impressions Tracking, Click Tracking, CTR Analytics, Export Reports
- Export CSV button (enabled only when exportEnabled toggle is on)
- Export fetches /api/ads, builds CSV client-side, triggers download
- Save button calls PUT /api/settings/analytics-prefs

## Task 12: Load settings on mount
- useEffect on mount: fetch all settings sections in parallel
- Populate all useState values from API responses
- Show loading skeleton or spinner while fetching
