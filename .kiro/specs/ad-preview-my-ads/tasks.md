# Implementation Plan: Ad Preview & My Ads

## Overview

This plan implements two tightly integrated features: **Live Ad Preview** (a modal on `CreateAdPage` showing how the banner appears across all four slot positions with colour-coded availability) and **My Ads Page** (a new `/my-ads` route where sponsors manage their ad portfolio). The backend gains four new routes, a new `AdSlot` model, an extended `Ad` model, and an upgraded auto-expiry job. The frontend gains four new components, a new page, and sidebar/routing updates.

Implementation order: data models → backend routes → frontend components → wiring → tests.

---

## Tasks

- [x] 1. Extend the Ad model and create the AdSlot model
  - [x] 1.1 Add `slotId` field and `Expired` status to `backend/models/Ad.js`
    - Add `slotId: { type: String, enum: ['header','sidebar','content','footer', null], default: null, index: true }` to `AdSchema`
    - Extend the `adStatus` enum to include `'Expired'` alongside the existing values
    - _Requirements: 14.1, 14.2_

  - [x] 1.2 Create `backend/models/AdSlot.js` with the full AdSlot schema
    - Define fields: `slotId` (String, enum, required), `championshipId` (Number, required, indexed), `adId` (ObjectId ref `Ad`, default null), `isBooked` (Boolean, default false, indexed), `bookedBy` (String, default null), `bookedAt` (Date, default null), `releasedAt` (Date, default null)
    - Add compound unique index `{ slotId: 1, championshipId: 1 }`
    - Store in collection `ad_slots`
    - _Requirements: 15.1, 15.2, 15.3_

  - [ ]* 1.3 Write property test for AdSlot compound-key uniqueness and slot colour exclusivity (Property 1, Property 5)
    - **Property 1: Slot Colour Exclusivity** — for any slot object, exactly one of `isSelected`, `isBooked`, `isAvailable` is true
    - **Property 5: Slot Release on Ad Deletion** — after delete, `isBooked: false` and `adId: null`
    - Add to `backend/tests/ad-preview.pbt.test.js`
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4, 13.3, 13.4**

- [x] 2. Implement backend routes — slots, my-ads, get-by-id
  - [x] 2.1 Add `GET /api/ads/slots/:champId` route to `backend/routes/ads.js`
    - Place this route **before** the existing `GET /:adId` wildcard to avoid route shadowing
    - Validate `champId` is a valid number; return HTTP 400 if not
    - Query `AdSlot.find({ championshipId: champId })` and build a four-slot response using `ALL_SLOT_IDS = ['header','sidebar','content','footer']`
    - For slots not yet in the DB, return `{ isAvailable: true, isBooked: false, bookedBy: null }`
    - Set `isAvailable = !isBooked` for existing slots
    - Protect with `requireAuth`
    - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 17.1, 17.6_

  - [x] 2.2 Add `GET /api/ads/my-ads` route to `backend/routes/ads.js`
    - Place before the wildcard `GET /:adId` route
    - Query `Ad.find({ ownerEmail: req.user.email }).sort({ createdAt: -1 }).lean()`
    - Return `{ success: true, ads }` on success; HTTP 500 on DB error
    - Protect with `requireAuth`
    - _Requirements: 10.1, 10.2, 10.3, 10.5, 17.1, 17.2_

  - [x] 2.3 Add `GET /api/ads/:id` route to `backend/routes/ads.js`
    - Find ad by `req.params.id`; return HTTP 404 if not found
    - Return HTTP 403 if `ad.ownerEmail !== req.user.email`
    - Return HTTP 200 with `{ success: true, ad }` on success
    - Protect with `requireAuth`
    - _Requirements: 11.1, 11.2, 11.3, 11.4, 17.1, 17.2_

  - [ ]* 2.4 Write property test for slot count invariant and my-ads isolation (Property 2, Property 8)
    - **Property 2: Slot Count Invariant** — `getSlotAvailability` always returns exactly four slot objects for any valid `champId`
    - **Property 8: My Ads Isolation** — `getMyAds` never returns ads where `ownerEmail !== req.user.email`
    - Add to `backend/tests/ad-preview.pbt.test.js`
    - **Validates: Requirements 9.2, 9.3, 10.2, 10.4**

- [x] 3. Implement backend routes — update and delete
  - [x] 3.1 Add `PUT /api/ads/:id` route to `backend/routes/ads.js`
    - Find ad by `req.params.id`; return HTTP 404 if not found
    - Return HTTP 403 if `ad.ownerEmail !== req.user.email`
    - Apply explicit allowlist: only update `title`, `brandName`, `url`, `description`, `adStatus` from `req.body`
    - Restrict `adStatus` to `['ACTIVE', 'INACTIVE']`; return HTTP 400 for any other value
    - Return HTTP 200 with `{ success: true, ad }` on success
    - Protect with `requireAuth`
    - _Requirements: 12.1, 12.2, 12.3, 12.4, 12.5, 12.6, 12.7, 17.1, 17.4, 17.5_

  - [x] 3.2 Add `DELETE /api/ads/:id` route to `backend/routes/ads.js`
    - Find ad by `req.params.id`; return HTTP 404 if not found
    - Return HTTP 403 if `ad.ownerEmail !== req.user.email`
    - If `ad.slotId && ad.championshipId`, call `AdSlot.updateOne({ slotId, championshipId }, { $set: { isBooked: false, adId: null, releasedAt: new Date() } })`
    - Call `Ad.findByIdAndDelete(req.params.id)`
    - Return HTTP 200 with `{ success: true, message: 'Ad deleted' }`
    - Protect with `requireAuth`
    - _Requirements: 13.1, 13.2, 13.3, 13.4, 13.5, 13.6, 17.1, 17.2, 17.3_

  - [ ]* 3.3 Write property test for ownership enforcement and immutable fields (Property 4, Property 10)
    - **Property 4: Ownership Enforcement on Mutation** — PUT and DELETE with mismatched `ownerEmail` always return HTTP 403 and do not modify the ad
    - **Property 10: Immutable Fields on Update** — `ownerEmail`, `championshipId`, `slotId`, `payment`, `createdAt` remain unchanged after any PUT request
    - Add to `backend/tests/ad-preview.pbt.test.js`
    - **Validates: Requirements 12.3, 12.4, 12.5, 13.5, 17.3, 17.4**

- [x] 4. Upgrade the auto-expiry background job in `backend/server.js`
  - [x] 4.1 Replace the existing `setInterval` expiry logic with the new multi-status expiry job
    - Change the query filter from `{ adStatus: 'ACTIVE' }` to `{ adStatus: { $in: ['Active', 'ACTIVE', 'Approved'] }, endDate: { $lte: now } }`
    - For each expired ad, set `adStatus: 'Expired'` (not `'INACTIVE'`)
    - For each expired ad with `slotId && championshipId`, call `AdSlot.updateOne(...)` to release the slot (`isBooked: false`, `adId: null`, `releasedAt: now`)
    - Log the count of expired ads when `modifiedCount > 0`
    - Import `AdSlot` model at the top of the async IIFE
    - _Requirements: 16.1, 16.2, 16.3, 16.4, 16.5, 16.6_

  - [ ]* 4.2 Write property test for expiry job completeness (Property 6)
    - **Property 6: Expiry Job Completeness** — for any ad where `endDate <= now` and `adStatus IN ['Active','ACTIVE','Approved']`, after the job runs, `adStatus === 'Expired'` and its slot is released
    - Add to `backend/tests/ad-preview.pbt.test.js`
    - **Validates: Requirements 16.2, 16.3, 16.4, 16.5**

- [x] 5. Checkpoint — Backend complete
  - Ensure all backend tests pass: `cd backend && npx jest --testPathPattern=ad-preview`
  - Verify the four new routes are reachable and the expiry job logic is correct
  - Ask the user if any questions arise before proceeding to frontend work.

- [x] 6. Create the `SlotMockup` component
  - [x] 6.1 Create `src/components/SlotMockup.jsx`
    - Accept props: `slot` (SlotAvailability), `previewImage` (string | null), `title` (string), `brandName` (string)
    - Apply colour rules: `isSelected` → blue border + "Your Ad" badge; `isBooked && !isSelected` → red border + "Booked" badge; `isAvailable && !isSelected` → green border + "Available" badge
    - Render the ad creative image (or placeholder icon) inside the slot frame
    - Each slot renders a label (Header Banner / Sidebar / Content Area / Footer Banner)
    - _Requirements: 2.1, 2.2, 2.3, 2.4_

  - [ ]* 6.2 Write property test for slot colour exclusivity in the UI (Property 1)
    - **Property 1: Slot Colour Exclusivity** — for any valid slot object, `computeSlotColour(slot)` returns exactly one of `'blue'`, `'red'`, or `'green'`
    - Add to `src/tests/adPreview.pbt.test.js` (create file; use `fast-check` via `vitest`)
    - **Validates: Requirements 2.1, 2.2, 2.3, 2.4**

- [x] 7. Create the `AdPreviewModal` component
  - [x] 7.1 Create `src/components/AdPreviewModal.jsx`
    - Accept props: `isOpen`, `onClose`, `formData`, `slots`
    - When `isOpen` is false, render nothing (or return null)
    - Render a full-screen backdrop; close on backdrop click or "Close" button click
    - Render four `SlotMockup` panels in a responsive grid (2×2 on desktop, 1-column on mobile)
    - Render an ad details panel: image, title, brand name, URL, championship name, slot name, subscription plan, start date, end date, total price
    - Apply smooth open/close CSS transition (opacity + scale)
    - Display "Slot availability could not be loaded" notice when slots are all-available fallback
    - _Requirements: 1.1, 1.3, 1.4, 1.5, 1.6, 18.2_

  - [ ]* 7.2 Write property test for preview state immutability (Property 7)
    - **Property 7: Preview Does Not Mutate State** — for any `formData` object, opening and closing `AdPreviewModal` leaves all form fields unchanged
    - Add to `src/tests/adPreview.pbt.test.js`
    - **Validates: Requirements 1.6**

- [x] 8. Integrate the Preview button into `CreateAdPage`
  - [x] 8.1 Modify `src/components/CreateAdPage.jsx` to add the "Preview Ad" button and wire up `AdPreviewModal`
    - Add state: `previewOpen` (boolean), `previewSlots` (array)
    - Add `handlePreviewClick` function:
      - If `title.trim()` is empty or `brandName.trim()` is empty, set an inline warning "Fill in title and brand name to preview" and return
      - Otherwise fetch `GET /api/ads/slots/:champId` (if `sponsorship?.championshipId` is set) using the JWT from `localStorage`
      - On fetch failure, use the four-slot all-available fallback
      - Annotate each slot with `isSelected: slot.slotId === selectedSlot`
      - Set `previewSlots` and `previewOpen(true)`
    - Render `<AdPreviewModal isOpen={previewOpen} onClose={() => setPreviewOpen(false)} formData={...} slots={previewSlots} />`
    - Add "👁️ Preview Ad" button next to the "Pay & Submit" button
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6_

- [x] 9. Create the `AdCard` component
  - [x] 9.1 Create `src/components/AdCard.jsx`
    - Accept props: `ad`, `onPreview`, `onEdit`, `onRenew`, `onDelete`, `onPause`, `onResume`
    - Display: banner thumbnail (or `🖼️` placeholder), championship name, slot name, subscription plan, payment status, start date, expiry date, impressions, clicks
    - Implement `statusConfig` mapping for all valid `adStatus` values: `Active`/`ACTIVE` → green "Active"; `Pending` → amber "Pending"; `Expired`/`INACTIVE`/`Completed` → gray with respective labels; `Rejected` → red "Rejected"; `Approved` → blue "Approved"
    - Conditionally render action buttons: "Pause" when `Active`/`ACTIVE`; "Resume" when `INACTIVE`; "Renew" when `Expired`/`Completed`; always show "Preview", "Edit", "Delete"
    - _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 18.3_

  - [ ]* 9.2 Write property test for status badge mapping exhaustiveness (Property 9)
    - **Property 9: Status Badge Mapping Exhaustiveness** — for every valid `adStatus` value, `statusConfig[adStatus]` returns a non-null object with defined `color` and `label` strings
    - Add to `src/tests/adPreview.pbt.test.js`
    - **Validates: Requirements 5.2, 5.3**

- [ ] 10. Create the `MyAds` page
  - [x] 10.1 Create `src/components/MyAds.jsx` with data fetching and analytics summary
    - On mount, read JWT from `localStorage`; if absent, `navigate('/login')`
    - Fetch `GET /api/ads/my-ads` with Bearer token; set `loading`, `error`, `ads` state
    - On non-200 or network error, set `error` state and show error message + "Retry" button
    - Compute analytics client-side: `totalImpressions`, `totalClicks`, `activeCount` (ads where `adStatus IN ['Active','ACTIVE']`)
    - Render analytics summary section at the top
    - _Requirements: 3.1, 4.1, 4.2, 4.3, 4.4, 7.1, 7.2, 7.3_

  - [-] 10.2 Add status tabs and `filterAdsByTab` logic to `MyAds.jsx`
    - Implement `filterAdsByTab(ads, tab)` as a pure function:
      - `'all'` → return all ads unchanged
      - `'active'` → `adStatus IN ['Active', 'ACTIVE']`
      - `'pending'` → `adStatus === 'Pending'`
      - `'expired'` → `adStatus IN ['Expired', 'INACTIVE', 'Completed']`
      - `'rejected'` → `adStatus === 'Rejected'`
    - Render five tab buttons (All, Active, Pending, Expired, Rejected) with active-tab highlight
    - Display filtered ads as `AdCard` grid (responsive: 1 col mobile, 2 col tablet, 3 col desktop)
    - Show empty-state message when no ads match the selected tab
    - _Requirements: 3.2, 3.3, 3.4, 3.5, 3.6, 3.7, 3.8, 18.1, 18.4_

  - [ ]* 10.3 Write property test for tab filter completeness (Property 3)
    - **Property 3: Tab Filter Completeness** — for any array of ads, the union of `active + pending + expired + rejected` tabs equals the `all` tab with no duplicates
    - Add to `src/tests/adPreview.pbt.test.js`
    - **Validates: Requirements 3.3, 3.4, 3.5, 3.6, 3.7, 3.8**

  - [ ] 10.4 Implement lifecycle action handlers in `MyAds.jsx`
    - `handlePause(adId)`: send `PUT /api/ads/:id` with `{ adStatus: 'INACTIVE' }`; on success update ad in state; on error show toast "Failed to update ad status — please try again" and revert badge
    - `handleResume(adId)`: send `PUT /api/ads/:id` with `{ adStatus: 'Active' }`; on success update ad in state
    - `handleDelete(adId)`: show `window.confirm` dialog; on confirm send `DELETE /api/ads/:id`; on success remove ad from state and show success toast; on HTTP 403 show "You do not have permission to delete this ad"; on cancel do nothing
    - `handleEdit(ad)`: navigate to `/ads` with ad data in location state (for future edit flow)
    - `handleRenew(ad)`: navigate to `/ads` with ad data pre-filled
    - Pass all handlers as props to `AdCard`
    - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.6, 6.7, 6.8_

- [ ] 11. Update `Sidebar.jsx` and `App.jsx` routing
  - [~] 11.1 Add "See My Ads" nav link to `src/components/Sidebar.jsx`
    - Import `FaRectangleList` (or `FaList`) from `react-icons/fa6`
    - Add `<CustomNavLink to="/my-ads" icon={<FaRectangleList />} text="See My Ads" />` after the "Banner Ad" link
    - _Requirements: 8.1, 8.2_

  - [~] 11.2 Add `/my-ads` route to `src/App.jsx`
    - Import `MyAds` from `./components/MyAds`
    - Add `<Route path="/my-ads" element={<MyAds />} />` inside the dashboard layout routes
    - _Requirements: 3.1, 8.1_

- [~] 12. Final checkpoint — Full integration
  - Ensure all frontend and backend tests pass
  - Verify the preview modal opens from `CreateAdPage`, slot colours render correctly, and the modal closes without mutating form state
  - Verify `/my-ads` loads ads, tabs filter correctly, and pause/resume/delete actions work end-to-end
  - Ask the user if any questions arise before marking the feature complete.

---

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP
- All property-based tests use `fast-check` (already in `backend/devDependencies`); frontend PBTs use `fast-check` via Vitest
- Backend PBT file: `backend/tests/ad-preview.pbt.test.js`
- Frontend PBT file: `src/tests/adPreview.pbt.test.js` (create directory `src/tests/` if it does not exist)
- The `GET /api/ads/slots/:champId`, `GET /api/ads/my-ads`, and `GET /api/ads/:id` routes **must** be registered before the existing wildcard `GET /:adId` route in `ads.js` to avoid Express route shadowing
- The existing `PATCH /:adId/status` route remains unchanged; the new `PUT /:id` route is additive
- `filterAdsByTab` should be exported as a named function from `MyAds.jsx` (or a separate `src/utils/adFilters.js`) so it can be unit-tested independently
- `computeSlotColour` should be exported from `SlotMockup.jsx` for the same reason
- Checkpoints at tasks 5 and 12 ensure incremental validation before moving between backend and frontend phases

---

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "2.1", "2.2", "2.3"] },
    { "id": 2, "tasks": ["2.4", "3.1", "3.2"] },
    { "id": 3, "tasks": ["3.3", "4.1"] },
    { "id": 4, "tasks": ["4.2", "6.1"] },
    { "id": 5, "tasks": ["6.2", "7.1"] },
    { "id": 6, "tasks": ["7.2", "9.1"] },
    { "id": 7, "tasks": ["8.1", "9.2", "10.1"] },
    { "id": 8, "tasks": ["10.2", "10.4"] },
    { "id": 9, "tasks": ["10.3", "11.1", "11.2"] }
  ]
}
```
