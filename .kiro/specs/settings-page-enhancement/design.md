# Settings Page Enhancement — Technical Design

## High-Level Design

### Architecture Overview

The Settings page is a single-page React component (`Setting1.jsx`) with an internal left-sidebar navigation. It communicates with a new Express router (`/api/settings`) backed by an extended `VerifiedUser` MongoDB model. All state is local React `useState` — no Redux.

```
┌─────────────────────────────────────────────────────────┐
│  Setting1.jsx                                           │
│  ┌──────────────┐  ┌──────────────────────────────────┐ │
│  │ SettingsSide │  │  Section Panel (active section)  │ │
│  │ bar          │  │  - ProfileSection                │ │
│  │ - Profile    │  │  - PaymentSection                │ │
│  │ - Payment    │  │  - ApiSection                    │ │
│  │ - API        │  │  - AdvertisementSection          │ │
│  │ - Ads        │  │  - NotificationSection           │ │
│  │ - Notifs     │  │  - SecuritySection               │ │
│  │ - Security   │  │  - AnalyticsSection              │ │
│  │ - Analytics  │  └──────────────────────────────────┘ │
│  └──────────────┘                                       │
│  ┌─────────────────────────────────────────────────────┐ │
│  │  ToastNotification (fixed, top-right)               │ │
│  └─────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Backend Architecture

```
/api/settings
  GET    /profile          → fetch user profile + settings
  PUT    /profile          → update name, email, phone, logoUrl, password
  GET    /payment          → fetch Razorpay keys + transaction history
  PUT    /payment          → update Razorpay Key ID + Secret
  GET    /api-keys         → list API keys
  POST   /api-keys         → generate new API key
  DELETE /api-keys/:id     → revoke API key
  PUT    /domain-whitelist → update allowed domains
  GET    /ad-settings      → fetch ad pricing + slot config
  PUT    /ad-settings      → update pricing, slot availability, auto-expiry
  GET    /notifications    → fetch notification preferences
  PUT    /notifications    → update notification preferences
  GET    /security         → fetch 2FA status + login sessions
  PUT    /security/2fa     → toggle 2FA
  DELETE /security/sessions/:id → revoke session
  GET    /analytics-prefs  → fetch analytics preferences
  PUT    /analytics-prefs  → update analytics preferences
  GET    /analytics/export → export ad data as CSV
```

### Data Model Extensions

`VerifiedUser` schema gains optional settings fields:

```js
// Profile additions
phone: String,
logoUrl: String,          // base64 or URL

// Payment
razorpayKeyId: String,
razorpaySecret: String,   // stored encrypted in prod

// API & Integration
apiKeys: [{
  id: String,             // uuid
  key: String,            // bp_ + 32 hex chars
  label: String,
  createdAt: Date,
  lastUsed: Date
}],
domainWhitelist: [String],

// Advertisement Settings
adPricing: {
  daily: { type: Number, default: 100 },
  weekly: { type: Number, default: 600 },
  monthly: { type: Number, default: 2000 }
},
slotAvailability: { type: Boolean, default: true },
autoAdExpiry: { type: Boolean, default: true },

// Notification Preferences
notificationPrefs: {
  emailNotifications: { type: Boolean, default: true },
  paymentAlerts: { type: Boolean, default: true },
  adExpiryReminders: { type: Boolean, default: true },
  bookingConfirmations: { type: Boolean, default: true }
},

// Security
twoFactorEnabled: { type: Boolean, default: false },
loginSessions: [{
  sessionId: String,
  device: String,
  ip: String,
  loginAt: Date,
  isActive: Boolean
}],

// Analytics Preferences
analyticsPrefs: {
  impressionTracking: { type: Boolean, default: true },
  clickTracking: { type: Boolean, default: true },
  ctrAnalytics: { type: Boolean, default: true },
  exportEnabled: { type: Boolean, default: true }
}
```

---

## Low-Level Design

### Frontend Component Structure

```
Setting1.jsx
├── useState: activeSection ('profile' | 'payment' | 'api' | 'ads' | 'notifications' | 'security' | 'analytics')
├── useState: toast { show, message, type ('success'|'error') }
├── useState: loading (per-section save state)
├── useState: profileData { name, email, phone, logoUrl, currentPassword, newPassword, confirmPassword }
├── useState: paymentData { razorpayKeyId, razorpaySecret, paymentStatus, transactions[] }
├── useState: apiData { apiKeys[], domainWhitelist[], embedCode }
├── useState: adSettings { dailyPrice, weeklyPrice, monthlyPrice, slotAvailability, autoExpiry }
├── useState: notifPrefs { emailNotifications, paymentAlerts, adExpiryReminders, bookingConfirmations }
├── useState: securityData { twoFactorEnabled, sessions[], devices[] }
├── useState: analyticsPrefs { impressionTracking, clickTracking, ctrAnalytics, exportEnabled }
│
├── showToast(message, type) → sets toast, auto-clears after 3s
├── handleSave(section) → calls API, shows toast
├── handleLogoUpload(e) → reads file as base64, sets profileData.logoUrl
├── generateApiKey() → POST /api/settings/api-keys
├── revokeApiKey(id) → DELETE /api/settings/api-keys/:id
├── exportCSV() → GET /api/settings/analytics/export, triggers download
│
├── <SettingsSidebar activeSection onSelect />
├── <ToastNotification toast />
└── Section panels (conditional render by activeSection)
```

### API Key Format
```
bp_<32 hex characters>
Example: bp_a3f8c2d1e4b5f6a7b8c9d0e1f2a3b4c5
```
Generated server-side with `crypto.randomBytes(16).toString('hex')`.

### Toast Component
```jsx
// Fixed position top-right, auto-dismiss after 3000ms
// Green for success, red for error
// Slide-in animation via Tailwind translate classes
```

### Widget Embed Code Template
```html
<script src="https://brandadmin.app/widget.js"
  data-api-key="<USER_API_KEY>"
  data-domain="<USER_DOMAIN>">
</script>
```

### CSV Export Format
```
Ad Title, Brand, Status, Start Date, End Date, Impressions, Clicks, CTR, Revenue
```
Generated client-side from `/api/ads` response using Blob + URL.createObjectURL.

### Auth Pattern (consistent with existing routes)
All `/api/settings` routes use the same `requireAuth` middleware pattern from `payment.js`:
```js
const auth = req.headers.authorization; // Bearer <token>
req.user = jwt.verify(token, secret);   // { email }
```

### Section Navigation Items
```js
const NAV_ITEMS = [
  { id: 'profile',       icon: 'fa-user',          label: 'Profile Settings' },
  { id: 'payment',       icon: 'fa-credit-card',   label: 'Payment Settings' },
  { id: 'api',           icon: 'fa-plug',           label: 'API & Integration' },
  { id: 'ads',           icon: 'fa-bullhorn',       label: 'Advertisement Settings' },
  { id: 'notifications', icon: 'fa-bell',           label: 'Notification Settings' },
  { id: 'security',      icon: 'fa-shield-halved',  label: 'Security Settings' },
  { id: 'analytics',     icon: 'fa-chart-line',     label: 'Analytics Preferences' },
]
```
