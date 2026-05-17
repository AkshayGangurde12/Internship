# Settings Page Enhancement — Requirements

## R1 — Profile Settings
- R1.1: Admin can view and edit their name, email, phone number
- R1.2: Admin can upload a company logo (file input, stored as base64)
- R1.3: Admin can change password by providing current + new + confirm password
- R1.4: Saving profile shows a success toast; validation errors show an error toast
- R1.5: Email must match valid email format; phone must be non-empty

## R2 — Payment Settings
- R2.1: Admin can view and update Razorpay Key ID
- R2.2: Admin can view and update Razorpay Secret (masked by default, reveal on click)
- R2.3: Payment status badge shows current gateway status (Active/Inactive)
- R2.4: Transaction history table shows last 10 transactions with date, amount, status

## R3 — API & Integration
- R3.1: Admin can generate a new API key (format: `bp_` + 32 hex chars)
- R3.2: Admin can view all existing API keys with creation date and last-used date
- R3.3: Admin can revoke any API key
- R3.4: Admin can manage a domain whitelist (add/remove domains)
- R3.5: Widget embed code is auto-generated using the active API key and first whitelisted domain
- R3.6: Embed code is copyable with a one-click copy button

## R4 — Advertisement Settings
- R4.1: Admin can set default pricing for Daily, Weekly, and Monthly ad slots (in INR)
- R4.2: Pricing values must be positive numbers
- R4.3: Admin can toggle slot availability (on/off)
- R4.4: Admin can toggle auto ad expiry (on/off)
- R4.5: Saving ad settings persists to backend and shows toast

## R5 — Notification Settings
- R5.1: Admin can toggle email notifications on/off
- R5.2: Admin can toggle payment alerts on/off
- R5.3: Admin can toggle ad expiry reminders on/off
- R5.4: Admin can toggle booking confirmations on/off
- R5.5: All toggles use the orange-themed custom toggle switch

## R6 — Security Settings
- R6.1: Admin can enable/disable two-factor authentication
- R6.2: Active login sessions are listed with device, IP, and login time
- R6.3: Admin can revoke any individual session
- R6.4: Device history shows last 5 unique devices used
- R6.5: JWT session info (expiry, issued-at) is displayed for the current session

## R7 — Analytics Preferences
- R7.1: Admin can toggle ad impressions tracking on/off
- R7.2: Admin can toggle click tracking on/off
- R7.3: Admin can toggle CTR analytics on/off
- R7.4: Admin can toggle export reports on/off
- R7.5: Export button downloads a CSV of all ad data when export is enabled

## R8 — UI / UX
- R8.1: Settings page uses a left sidebar for section navigation (7 items)
- R8.2: Active section is highlighted with orange border and background
- R8.3: Each section is a white card with orange top-accent bar
- R8.4: Save button per section triggers API call and shows toast
- R8.5: Toast notifications appear top-right, auto-dismiss after 3 seconds
- R8.6: Page is responsive — sidebar collapses to top tabs on mobile
- R8.7: Design matches existing orange theme (orange-500, orange-600 gradients)
