# Implementation Plan: Sponsorship Booking Flow

## Overview

Implement a complete end-to-end sponsorship booking flow on top of the existing MERN stack. The work is split into backend (models → services → routes → server wiring) and frontend (ChampionshipPage refactor → new SponsorBookingPage → CreateAdPage extension → new modal + toast). Each task builds on the previous one; no code is left orphaned.

The design uses JavaScript/JSX throughout (matching the existing codebase), so all implementation tasks use JavaScript on the backend and React/JSX on the frontend.

---

## Tasks

- [x] 1. Create the `SponsorshipBooking` Mongoose model
  - Create `backend/models/SponsorshipBooking.js` with the schema defined in the design document
  - Fields: `championshipId` (Number, required, indexed), `userId` (String, ownerEmail), `adId` (ObjectId, ref `'Ad'`), `selectedPlan` (enum DAILY/WEEKLY/MONTHLY), `duration` (Number), `totalPrice` (Number), `bookingDate` (Date, default now), `sponsorshipStatus` (enum ACTIVE/CANCELLED/EXPIRED, default ACTIVE), `sponsorshipStart` (Date), `sponsorshipEnd` (Date), `payment` sub-document (paymentId, orderId, amount, paymentStatus, paymentSignature)
  - Add compound index `{ championshipId: 1, sponsorshipStatus: 1 }` for slot-count queries
  - Collection name: `sponsorship_bookings`
  - _Requirements: 7.2_

- [x] 2. Extend the `Ad` model with `championshipId`
  - In `backend/models/Ad.js`, add `championshipId: { type: Number, default: null, index: true }` to `AdSchema`
  - Add compound index `{ championshipId: 1, adStatus: 1 }` to support the championship-ads query
  - _Requirements: 7.3, 9.1_

- [x] 3. Extend the `Championship` model with sponsorship date fields
  - In `backend/models/Championship.js`, add `sponsorship_start_date: { type: String, default: null }` and `sponsorship_end_date: { type: String, default: null }` to `ChampionshipSchema`
  - These fields are optional and default to `null`; `sponsorship_status` already exists
  - _Requirements: 7.4_

- [ ] 4. Implement the sponsorship service
  - Create `backend/services/sponsorshipService.js`
  - [x] 4.1 Implement `computeSponsorshipPrice(plan, duration)`
    - Define `SPONSORSHIP_PRICING` constant: `{ DAILY: { unitPrice: 100, min: 1, max: 30 }, WEEKLY: { unitPrice: 500, min: 1, max: 12 }, MONTHLY: { unitPrice: 1500, min: 1, max: 3 } }`
    - Throw `ValidationError` for unknown plan or out-of-range duration
    - Return `unitPrice * duration`
    - _Requirements: 3.3, 10.7_

  - [ ]* 4.2 Write property test for `computeSponsorshipPrice` (Property 3)
    - **Property 3: Price Computation Correctness**
    - Use `fast-check` to generate `(plan, duration)` pairs within each plan's valid range and assert `result === unitPrice * duration`
    - Also assert that invalid plans and out-of-range durations throw
    - **Validates: Requirements 3.3, 10.7**

  - [x] 4.3 Implement `getSponsorshipAvailability(champId, userEmail)`
    - Look up `Championship.findOne({ championship_id: champId })`; return 404 if not found
    - Compare `champ.end_date` to `Date.now()`; return `{ isExpired: true, availableSlots: 0 }` with HTTP 410 signal if expired
    - Count active bookings: `SponsorshipBooking.countDocuments({ championshipId: champId, sponsorshipStatus: 'ACTIVE' })`
    - Compute `availableSlots = SPONSORSHIP_TOTAL_SLOTS - bookedSlots` (clamp to 0)
    - Check `userAlreadyBooked` by querying for `{ championshipId: champId, userId: userEmail, sponsorshipStatus: 'ACTIVE' }`
    - Return full availability object including `plans` array from `SPONSORSHIP_PRICING`
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5_

  - [ ]* 4.4 Write property test for `getSponsorshipAvailability` (Property 2)
    - **Property 2: Available Slots Invariant**
    - Mock `SponsorshipBooking.countDocuments` with fast-check integers in `[0, totalSlots]`; assert `availableSlots === totalSlots - bookedSlots` and `availableSlots >= 0`
    - **Validates: Requirements 2.2, 2.5**

  - [x] 4.5 Implement `createSponsorshipBooking(champId, userEmail, adId, plan, duration, price, payment)`
    - Re-validate availability by calling `getSponsorshipAvailability` (server-side guard)
    - Throw `GoneError` if expired, `ConflictError('SLOTS_FULL')` if full, `ConflictError('ALREADY_BOOKED')` if duplicate
    - Create `SponsorshipBooking` document
    - If `newBookedCount >= SPONSORSHIP_TOTAL_SLOTS`, update `Championship.sponsorship_status` to `'Booked'`
    - Update `Ad.championshipId` via `Ad.updateOne({ _id: adId }, { $set: { championshipId: champId } })`
    - Return the created booking document
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 7.1, 7.2, 7.3, 7.4_

  - [ ]* 4.6 Write property test for duplicate booking prevention (Property 5)
    - **Property 5: Duplicate Booking Prevention**
    - Mock DB so a booking already exists for `(userId, championshipId)`; assert `createSponsorshipBooking` always throws `ConflictError` with `code: 'ALREADY_BOOKED'`
    - **Validates: Requirements 6.1, 10.4**

  - [ ]* 4.7 Write property test for slot capacity enforcement (Property 6)
    - **Property 6: Slot Capacity Enforcement**
    - Mock `bookedSlots === totalSlots`; assert `createSponsorshipBooking` always throws `ConflictError` with `code: 'SLOTS_FULL'`
    - **Validates: Requirements 6.2**

  - [ ]* 4.8 Write property test for expired championship rejection (Property 7)
    - **Property 7: Expired Championship Rejection**
    - Mock `end_date` to any date in the past; assert `createSponsorshipBooking` always throws `GoneError` with `code: 'EXPIRED'`
    - **Validates: Requirements 6.3, 2.3**

- [x] 5. Checkpoint — Ensure all service-layer tests pass
  - Ensure all tests pass, ask the user if questions arise.

- [x] 6. Implement the sponsorship controller
  - Create `backend/controllers/sponsorshipController.js`
  - [x] 6.1 Implement `getAvailability` handler for `GET /api/sponsorships/:champId`
    - Extract `champId` from `req.params`; extract `userEmail` from `req.user.email`
    - Call `getSponsorshipAvailability`; map service errors to HTTP 404 / 409 / 410 / 423
    - Return `{ success: true, data: availability }` on 200
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7_

  - [x] 6.2 Implement `bookSponsorship` handler for `POST /api/sponsorships/book`
    - Extract `championshipId`, `adId`, `selectedPlan`, `duration`, `totalPrice`, `payment` from `req.body`
    - Call `createSponsorshipBooking`; map service errors to HTTP 409 / 410
    - Return `{ success: true, booking }` with HTTP 201 on success
    - _Requirements: 6.1, 6.2, 6.3, 7.1, 7.2_

- [ ] 7. Implement the championship-ads controller
  - Create `backend/controllers/championshipAdsController.js`
  - [x] 7.1 Implement `getChampionshipAds` handler for `GET /api/championship-ads/:champId`
    - Query `Ad.find({ championshipId: Number(champId), adStatus: 'ACTIVE' })` selecting `_id`, `url`, `description`, `creativeImageDataUrl`, `impressions`, `clicks`
    - Return `{ success: true, ads }` — empty array when no ads found (HTTP 200)
    - No auth required (public endpoint)
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5_

  - [ ]* 7.2 Write property test for championship ads filter (Property 10)
    - **Property 10: Championship Ads Filter Correctness**
    - Use fast-check to generate a mixed array of ads (varying `championshipId` and `adStatus`); assert the handler returns only ads where both `championshipId === champId` AND `adStatus === 'ACTIVE'`
    - **Validates: Requirements 9.1, 9.2**

- [x] 8. Create sponsorship and championship-ads route files
  - [x] 8.1 Create `backend/routes/sponsorshipRoutes.js`
    - Import `requireAuth` middleware (copy pattern from `ads.js`)
    - `GET /sponsorships/:champId` → `requireAuth`, `getAvailability`
    - `POST /sponsorships/book` → `requireAuth`, `bookSponsorship`
    - _Requirements: 2.6, 7.6_

  - [x] 8.2 Create `backend/routes/championshipAdsRoutes.js`
    - `GET /championship-ads/:champId` → `getChampionshipAds` (no auth)
    - _Requirements: 9.4_

- [-] 9. Extend `POST /api/payment/verify` to handle sponsorship bookings
  - In `backend/routes/payment.js`, after the existing ad creation block, check if `req.body.championshipId` is present
  - If present, call `createSponsorshipBooking` with the newly created `ad._id`, the sponsorship fields from the request body, and the payment details
  - Pass `sponsorshipStart` and `sponsorshipEnd` from `req.body` to the booking
  - Return `{ success: true, ad, booking }` when sponsorship fields are present; keep existing `{ success: true, ad }` response for non-sponsorship flow
  - If `createSponsorshipBooking` throws, return the appropriate HTTP error and do NOT leave an orphaned Ad (delete the just-created ad or wrap in a try/catch that cleans up)
  - _Requirements: 7.1, 7.5_

- [~] 10. Register all new routes in `server.js`
  - Add `app.use('/api', require('./routes/sponsorshipRoutes'))` — mounts `GET /api/sponsorships/:champId` and `POST /api/sponsorships/book`
  - Add `app.use('/api', require('./routes/championshipAdsRoutes'))` — mounts `GET /api/championship-ads/:champId`
  - Place both registrations after the existing championship route line
  - _Requirements: 2.1, 6.1, 9.1_

- [~] 11. Checkpoint — Ensure all backend routes are reachable
  - Ensure all tests pass, ask the user if questions arise.

- [~] 12. Implement the toast notification utility
  - Create `src/utils/toast.js` — a lightweight inline toast system (no new npm package)
  - Expose `showToast(message, type)` where `type` is `'success' | 'error' | 'info'`
  - Inject a `<div id="toast-container">` into `document.body` if not present; append styled toast elements that auto-dismiss after 3 seconds
  - Match the existing orange/Tailwind color palette for success; red for error; blue for info
  - _Requirements: 10.2, 10.3, 10.4, 10.5_

- [~] 13. Create `BookingConfirmationModal.jsx`
  - Create `src/components/BookingConfirmationModal.jsx`
  - Accept props: `booking` (object), `onClose` (function), `onViewChampionships` (function)
  - Display: booking reference (`booking._id`), championship name, selected plan, duration, total price (formatted as ₹), payment ID
  - Render two buttons: "Close" (calls `onClose`) and "View Championships" (calls `onViewChampionships`)
  - Use Tailwind classes consistent with the existing orange design system; render as a centered overlay modal
  - _Requirements: 8.1, 8.2, 8.3_

- [ ] 14. Create `SponsorBookingPage.jsx`
  - Create `src/components/SponsorBookingPage.jsx`
  - [~] 14.1 Implement data fetching and state management
    - Read `champId` from `useParams()`; read championship details from `useLocation().state`
    - On mount, call `GET /api/sponsorships/:champId` with `Authorization: Bearer <token>` from `localStorage`
    - Manage state: `availability`, `selectedPlan`, `selectedDuration`, `loading`, `error`
    - Show spinner while loading; show error + Retry button on failure
    - _Requirements: 3.1, 3.7_

  - [~] 14.2 Render availability badges and plan cards
    - If `isFull`: show red "All Slots Full" badge, disable all plan cards, hide "Continue" button
    - If `isExpired`: show amber "Sponsorship Closed" badge, disable all plan cards, hide "Continue" button
    - If `userAlreadyBooked`: show blue "Already Booked by You" badge, disable all plan cards, hide "Continue" button
    - Otherwise: render three plan cards (DAILY ₹100/day, WEEKLY ₹500/week, MONTHLY ₹1500/month) with unit price, duration range, and a duration number input
    - Highlight the selected plan card with an orange border
    - _Requirements: 3.2, 3.4, 3.5, 3.6_

  - [~] 14.3 Implement price computation and navigation
    - Compute `sponsorshipPrice = selectedPlan.unitPrice * selectedDuration` and display it live
    - "Continue to Create Ad" button: validate plan selected and duration in range; if invalid show inline validation message; if valid call `navigate('/ads/create', { state: sponsorshipContext })`
    - Build `sponsorshipContext` with all seven required fields: `championshipId`, `championshipName`, `selectedPlan`, `selectedDuration`, `sponsorshipPrice`, `sponsorshipStartDate`, `sponsorshipEndDate`
    - "Cancel" button: `navigate('/championship')`
    - Disable all interactive controls while `loading` is true
    - _Requirements: 3.3, 3.8, 4.1, 4.2, 4.3, 10.1_

  - [ ]* 14.4 Write property test for sponsorship context completeness (Property 4)
    - **Property 4: Sponsorship Context Completeness**
    - Use fast-check to generate valid `(plan, duration)` combinations; assert the constructed `sponsorshipContext` object always contains all seven required fields with non-null values
    - **Validates: Requirements 4.1**

- [ ] 15. Modify `ChampionshipPage.jsx` — replace inline booking with `useNavigate`
  - Remove the `SponsorshipBookingPage` component defined inline in `ChampionshipPage.jsx` (the entire `const SponsorshipBookingPage = ...` block)
  - Remove `currentView` and `selectedChampionship` state; remove the `if (currentView === 'booking')` render branch
  - Import `useNavigate` from `react-router-dom`
  - Replace `handleSponsorshipBooking` body: call `navigate('/sponsor-booking/' + champ.championship_id, { state: { championshipId, championshipName, category, startDate, endDate } })`
  - Keep the "Book Me as Sponsor" / "Already Booked" conditional rendering logic unchanged
  - Keep the existing fetch, loading, error, and retry logic unchanged
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5_

- [ ]* 15.1 Write property test for button visibility (Property 1)
  - **Property 1: Button Visibility Matches Sponsorship Status**
  - Use fast-check to generate arrays of championship objects with random `sponsorship_status` values; assert that for every championship with `sponsorship_status !== 'Booked'` the "Book Me as Sponsor" button is rendered, and for every `'Booked'` championship the "Already Booked" label is rendered
  - **Validates: Requirements 1.2, 1.3**

- [ ] 16. Modify `CreateAdPage.jsx` — detect sponsorship context and extend payment flow
  - [~] 16.1 Detect sponsorship context on mount
    - Import `useLocation` and `useNavigate` from `react-router-dom`
    - Read `location.state` on mount; if it contains `championshipId`, set `sponsorshipMode = true` and store the context
    - Auto-fill `subscriptionType` from `selectedPlan`, `durationValue` from `selectedDuration`; render championship name and price as read-only display fields
    - Keep all existing form fields (URL, description, banner upload) editable
    - _Requirements: 5.1, 5.2, 5.5_

  - [~] 16.2 Add pre-payment slot re-validation
    - Before calling `POST /api/payment/create-order`, if in sponsorship mode, call `GET /api/sponsorships/:champId`
    - If `isFull` or `isExpired`, call `showToast` with the appropriate message and `navigate('/sponsor-booking/' + championshipId)`; abort payment
    - _Requirements: 5.3, 5.4_

  - [~] 16.3 Extend the Razorpay `handler` callback for sponsorship
    - In the `handler` function, if in sponsorship mode, add `championshipId`, `sponsorshipStart`, `sponsorshipEnd`, `selectedPlan`, `duration`, `totalPrice` to the `POST /api/payment/verify` request body
    - On success response containing `booking`, show `BookingConfirmationModal` with the booking data
    - On `onClose` or "View Championships": call `navigate('/championship')`
    - On payment cancel (`modal.ondismiss`): call `showToast('Payment cancelled', 'info')`
    - On payment failure: call `showToast(errorMessage, 'error')`
    - _Requirements: 8.1, 8.2, 8.3, 10.2, 10.3, 10.8_

  - [~] 16.4 Add loading state and disable controls during API calls
    - Add `submitting` boolean state; set to `true` before `create-order` call, `false` after modal opens or on error
    - Disable the "Pay & Submit Ad" button and show a spinner label while `submitting` is true
    - _Requirements: 10.1_

- [~] 17. Add `/sponsor-booking/:champId` route in `App.jsx`
  - Import `SponsorBookingPage` from `./components/SponsorBookingPage`
  - Add `<Route path="/sponsor-booking/:champId" element={<SponsorBookingPage />} />` inside the Sidebar layout `<Routes>` block, alongside the existing `/championship` route
  - _Requirements: 1.1, 3.1_

- [~] 18. Checkpoint — Wire everything together and verify end-to-end flow
  - Ensure all tests pass, ask the user if questions arise.

- [ ]* 19. Write integration tests for the booking API
  - [ ]* 19.1 Test `GET /api/sponsorships/:champId` with seeded DB
    - Seed a championship and 0, 2, and 5 active bookings; assert slot counts, `isFull`, `isExpired`, and `plans` shape are correct in each case
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 19.2 Test `POST /api/sponsorships/book` duplicate prevention
    - Create a booking for user A; attempt a second booking for the same user and championship; assert HTTP 409 with `code: 'ALREADY_BOOKED'`
    - _Requirements: 6.1_

  - [ ]* 19.3 Test `POST /api/payment/verify` sponsorship path
    - Mock Razorpay signature verification; call verify with sponsorship fields; assert `Ad.championshipId` is set, `SponsorshipBooking` is created, and `Championship.sponsorship_status` updates to `'Booked'` when slots are full
    - _Requirements: 7.1, 7.3, 7.4_

  - [ ]* 19.4 Write property test for ad-championship linkage (Property 8)
    - **Property 8: Ad-Championship Linkage After Booking**
    - For any successfully created booking, assert `Ad.championshipId === booking.championshipId`
    - **Validates: Requirements 7.3**

  - [ ]* 19.5 Write property test for championship status after full booking (Property 9)
    - **Property 9: Championship Status Reaches 'Booked' When Full**
    - Simulate bookings up to `totalSlots`; assert `Championship.sponsorship_status === 'Booked'` after the last booking
    - **Validates: Requirements 7.4**

  - [ ]* 19.6 Write property test for no booking on payment failure (Property 11)
    - **Property 11: No Booking Created on Payment Failure**
    - Simulate invalid Razorpay signature; assert no `SponsorshipBooking` document is created
    - **Validates: Requirements 7.5, 10.3, 10.8**

- [~] 20. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- The design uses JavaScript throughout — no TypeScript compilation step needed
- `SPONSORSHIP_TOTAL_SLOTS` defaults to 5; make it configurable via `process.env.SPONSORSHIP_TOTAL_SLOTS`
- The `SPONSORSHIP_PRICING` in the service uses the design-document rates (DAILY ₹100, WEEKLY ₹500, MONTHLY ₹1500); note the existing `CreateAdPage.jsx` uses different rates (₹600/week, ₹2000/month) — the sponsorship flow uses the design rates exclusively
- `fast-check` may need to be installed: `npm install --save-dev fast-check` in the backend directory before running property tests
- All new backend files follow the existing `require`/`module.exports` CommonJS pattern
- All new frontend files follow the existing functional component + Tailwind CSS pattern
- The inline `SponsorshipBookingPage` component currently in `ChampionshipPage.jsx` is replaced entirely by the new standalone page; no logic from it needs to be preserved (it used hardcoded mock data)
