# Implementation Tasks

## Sponsorship Ad Creation & Booking Flow

- [x] 1. Extend the Ad model with sponsorship fields
  - Add `title` (String, required) to `AdSchema` in `backend/models/Ad.js`
  - Add `brandName` (String, required) to `AdSchema`
  - Add `championshipId` (Number, default: null, index: true) to `AdSchema`
  - Extend `adStatus` enum to `['ACTIVE', 'INACTIVE', 'Pending', 'Approved', 'Rejected', 'Active', 'Completed']`
  - **File:** `backend/models/Ad.js`

- [x] 2. Extend POST /api/payment/verify for sponsorship ad creation
  - Accept `title`, `brandName`, `championshipId` in request body
  - Validate `title` and `brandName` are non-empty strings
  - When `championshipId` is present, set `adStatus: 'Pending'` instead of `'ACTIVE'`
  - Store `title`, `brandName`, `championshipId` on the created `Ad` document
  - Server-side compute `endDate` and `totalPrice` (do not trust client values)
  - Change success response to HTTP 201
  - **File:** `backend/routes/payment.js`

- [x] 3. Add PATCH /api/ads/:adId/status endpoint
  - Add route `PATCH /:adId/status` to `backend/routes/ads.js`
  - Require Bearer token auth (use existing `requireAuth` middleware)
  - Validate `adStatus` is one of `['Pending', 'Approved', 'Rejected', 'Active', 'Completed', 'ACTIVE', 'INACTIVE']`
  - Return HTTP 400 for invalid status, HTTP 404 if ad not found, HTTP 401 if unauthenticated
  - Return updated `Ad` document on success with HTTP 200
  - **File:** `backend/routes/ads.js`

- [x] 4. Add GET /api/championship-ads/:champId endpoint
  - Add route `GET /championship-ads/:champId` to `backend/routes/ads.js`
  - No auth required (public endpoint)
  - Query `Ad` collection for `championshipId === champId` and `adStatus !== 'Rejected'`
  - Return `{ success: true, ads: [...] }` with fields: `_id`, `title`, `brandName`, `url`, `description`, `creativeImageDataUrl`, `adStatus`, `impressions`, `clicks`
  - Return HTTP 200 with empty `ads` array when no ads found
  - Register route in `backend/server.js` under `/api/ads` prefix
  - **Files:** `backend/routes/ads.js`, `backend/server.js`

- [x] 5. Extend GET /api/ads/stats response
  - Include `title`, `brandName`, `championshipId`, and `adStatus` in each item of the `adStats` array
  - **File:** `backend/routes/ads.js`

- [x] 6. Extend CreateAdPage.jsx with new form fields and inline validation
  - Add `title` state and input field (required, shown above URL field)
  - Add `brandName` state and input field (required, shown above URL field)
  - Add `errors` state object `{}` for per-field inline validation messages
  - Replace all `alert()` calls with inline error messages rendered in red below each field
  - Add `validate()` function checking title, brandName, url, startDate, and duration range
  - Pass `title`, `brandName`, `championshipId` (from `location.state`) to `POST /api/payment/verify`
  - Update `SuccessModal` to show: ad title, championship name, subscription plan, total price, and "Pending Review" status note
  - On success modal close, navigate to `/dashboard` using `useNavigate` instead of `window.location.reload()`
  - Add file size validation in `handleImageUpload`: reject files over 10 MB with error message "File size must be under 10 MB"
  - Change file input `accept` to `"image/jpeg,image/png,image/gif,image/webp,video/mp4,video/webm"`
  - **File:** `src/components/CreateAdPage.jsx`

- [x] 7. Extend DashboardMain.jsx with sponsorship ad support
  - Update `statusBadge` function to handle all lifecycle values:
    - `Pending` → amber badge (`bg-amber-100 text-amber-700`)
    - `Approved` → blue badge (`bg-blue-100 text-blue-700`)
    - `Rejected` → red badge (`bg-red-100 text-red-700`)
    - `Active` → green badge (`bg-green-100 text-green-700`)
    - `Completed` → gray badge (`bg-gray-100 text-gray-600`)
    - Keep existing `ACTIVE` (green) and `INACTIVE` (gray) for backward compatibility
  - Add `Title`, `Brand`, and `Championship` columns to the Manage Ads table
  - Add an admin status `<select>` dropdown in the Status column for each ad row
  - On dropdown change, call `PATCH /api/ads/:adId/status` with the new status value
  - On success, update the corresponding ad in local `adStats` state without a full re-fetch
  - Show a brief inline success/error indicator after status update
  - **File:** `src/components/DashboardMain.jsx`

- [x] 8. Write property-based tests for correctness properties
  - Set up a test file at `backend/tests/sponsorship.pbt.test.js` using Jest
  - Install `fast-check` as a dev dependency if not already present
  - **P1** — Ad only created after payment: generate arbitrary ad payloads and assert every Ad in DB with `adStatus: 'Pending'` has `payment.paymentStatus === 'SUCCESS'`
  - **P2** — Championship link integrity: for any Ad with a non-null `championshipId`, assert a Championship document with that `championship_id` exists
  - **P3** — Status enum enforcement: generate arbitrary strings and assert `PATCH /api/ads/:id/status` rejects any value not in the valid enum
  - **P4** — Server-side price computation: generate arbitrary `(subscriptionType, durationValue)` pairs and assert `Ad.totalPrice === PRICING[subscriptionType].unitPrice * durationValue`
  - **P5** — Required fields present: assert every Ad created via the sponsorship flow has non-empty `title`, `brandName`, `url`, `ownerEmail`, `startDate`, `endDate`, and `payment.paymentId`
  - **P6** — Status transition guard: assert that calling `PATCH /api/ads/:id/status` on a `Rejected` ad returns HTTP 400
  - **File:** `backend/tests/sponsorship.pbt.test.js`
