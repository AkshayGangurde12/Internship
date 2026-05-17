# Implementation Plan: Banner Position Selector

## Overview

Extend the Create New Ad page with an 8-zone banner position selector. The work spans three layers: backend model/route changes (Ad, AdSlot, payment verify, slots endpoint), two new frontend components (InlineSlotPreview and BannerPositionModal), and wiring everything together inside CreateAdPage.

## Tasks

- [x] 1. Extend backend data models
  - [x] 1.1 Add `bannerPosition` field to `Ad` model
    - Open `backend/models/Ad.js`
    - Add `bannerPosition` field with `type: String`, enum of the 8 canonical values plus `null`, `default: null`, `index: true`
    - Leave the existing `slotId` field completely unchanged
    - _Requirements: 4.1, 4.2, 4.3, 4.5_

  - [x] 1.2 Extend `AdSlot.slotId` enum to 12 values
    - Open `backend/models/AdSlot.js`
    - Append the 8 new `BannerPosition` values to the existing `slotId` enum array while keeping the 4 legacy values (`header`, `sidebar`, `content`, `footer`)
    - The compound unique index `{ slotId: 1, championshipId: 1 }` must remain in place
    - _Requirements: 5.1, 5.2, 5.3_

- [ ] 2. Extend backend routes
  - [x] 2.1 Extend `ALL_SLOT_IDS` and `SLOT_LABELS` in `ads.js` to 12 entries
    - Open `backend/routes/ads.js`
    - Append the 8 new `BannerPosition` values to `ALL_SLOT_IDS` (keeping the 4 legacy values first)
    - Add the 8 new label entries to `SLOT_LABELS`
    - No other logic in the file changes — the existing loop over `ALL_SLOT_IDS` already handles the extended list
    - _Requirements: 8.1, 8.2, 8.3_

  - [ ]* 2.2 Write property test for slots endpoint — Property 7 & 8
    - **Property 7: Slots endpoint returns all 8 banner positions with correct shape**
    - **Validates: Requirements 8.1, 8.3**
    - **Property 8: Missing AdSlot treated as available**
    - **Validates: Requirements 8.2**
    - Use fast-check; mock `AdSlot.find` to return a random subset of the 12 slot IDs; assert the response contains exactly one entry per `BannerPosition` value with `slotId`, `label`, `isBooked`, `isAvailable`, `bookedBy` fields; assert absent slots have `isBooked: false` and `isAvailable: true`
    - Tag: `// Feature: banner-position-selector, Property 7 & 8`

  - [x] 2.3 Add `bannerPosition` validation and persistence to `POST /api/payment/verify`
    - Open `backend/routes/payment.js`
    - Destructure `bannerPosition` from `req.body`
    - Define `VALID_BANNER_POSITIONS` array of the 8 canonical values
    - Add validation: if `bp !== null` and not in `VALID_BANNER_POSITIONS`, return HTTP 400 with descriptive message and do NOT call `Ad.create()`
    - Pass `bannerPosition: bp` to the existing `Ad.create()` call
    - _Requirements: 6.1, 6.2, 6.3, 6.4_

  - [ ]* 2.4 Write property tests for payment verify route — Property 4, 5 & 6
    - **Property 4: bannerPosition round-trip through payment verify**
    - **Validates: Requirements 4.1, 4.4, 6.1, 7.1**
    - **Property 5: Invalid bannerPosition rejected by verify route**
    - **Validates: Requirements 6.3**
    - **Property 6: Missing or null bannerPosition defaults to null on the Ad document**
    - **Validates: Requirements 4.2, 4.5, 6.2, 7.2**
    - Use fast-check with mocked `Ad.create`; run ≥100 iterations per property
    - Tag: `// Feature: banner-position-selector, Property 4, 5 & 6`

- [x] 3. Checkpoint — backend complete
  - Ensure all tests pass, ask the user if questions arise.

- [x] 4. Build `InlineSlotPreview` component (`BannerPositionPreview.jsx`)
  - [x] 4.1 Create `src/components/BannerPositionPreview.jsx` with the `InlineSlotPreview` component
    - Export `BANNER_POSITIONS` and `BANNER_POSITION_LABELS` constants (8 values each)
    - Export a pure helper `computeZoneColour(slot, selectedPosition)` that returns `'selected' | 'booked' | 'available' | 'neutral'` as a deterministic function of `(isSelected, isBooked, isAvailable)`
    - Render an 8-zone CSS Grid: `header-banner` (full width), `header-left` / `header-right`, `content-left` / `content-right`, `sidebar-left` / `sidebar-right`, `footer-banner` (full width)
    - Apply colour classes per zone: selected → `border-orange-500 bg-orange-50`; available → `border-green-400 bg-green-50`; booked → `border-red-400 bg-red-50`; neutral → `border-gray-200 bg-gray-50`
    - Apply `transition-all duration-150` to each zone div
    - Render the uploaded creative thumbnail inside the selected zone when `previewImage` is provided
    - Show amber fallback warning banner when `fallback === true`
    - Show a loading skeleton when `loading === true`
    - Responsive: `grid-cols-1 sm:grid-cols-2` for the paired rows; full-width rows always span both columns
    - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 2.7, 8.4, 8.5, 9.2, 9.4, 9.5_

  - [ ]* 4.2 Write property test for `computeZoneColour` — Property 3
    - **Property 3: InlineSlotPreview zone colour is a deterministic function of availability state**
    - **Validates: Requirements 2.2, 2.3, 2.6, 8.4**
    - Use fast-check; generate random arrays of 8 `SlotAvailability` objects and random `selectedPosition` values (including `null`); assert each zone's colour matches the deterministic rule; assert at most one zone is in the `'selected'` state
    - Tag: `// Feature: banner-position-selector, Property 3`

  - [ ]* 4.3 Write property tests for `BANNER_POSITIONS` constants — Property 1 & 2
    - **Property 1: BannerPositionSelector option completeness**
    - **Validates: Requirements 1.1, 1.2**
    - **Property 2: Label-to-value mapping round-trip**
    - **Validates: Requirements 1.2**
    - Assert `BANNER_POSITIONS` has exactly 8 entries; assert `BANNER_POSITION_LABELS[v]` is defined for every `v` in `BANNER_POSITIONS`; assert round-trip `labelToValue(BANNER_POSITION_LABELS[v]) === v`
    - Tag: `// Feature: banner-position-selector, Property 1 & 2`

- [x] 5. Build `BannerPositionModal` component
  - [x] 5.1 Create `src/components/BannerPositionModal.jsx`
    - Import and render `InlineSlotPreview` from `BannerPositionPreview.jsx` at full modal width
    - Backdrop: `fixed inset-0 z-50 bg-black/60 backdrop-blur-sm`; close on backdrop click
    - Panel: `bg-white rounded-2xl shadow-2xl max-w-5xl` with `scale-100 opacity-100` transition (matching `AdPreviewModal` style)
    - Header: orange gradient bar with title "Position Preview" and a close button
    - Footer: "Close Preview" button
    - Accessibility: `role="dialog"`, `aria-modal="true"`, `aria-label="Banner Position Preview"`
    - Return `null` when `isOpen === false`
    - _Requirements: 3.2, 3.3, 3.4, 3.6, 3.7, 9.3_

- [ ] 6. Wire everything into `CreateAdPage.jsx`
  - [x] 6.1 Add `BannerPositionSelector` inline control and new state to `CreateAdPage`
    - Import `InlineSlotPreview` from `BannerPositionPreview.jsx` and `BannerPositionModal` from `BannerPositionModal.jsx`
    - Add state: `bannerPosition`, `positionSlots`, `positionFallback`, `positionLoading`, `positionModalOpen`
    - Add `previewPositionBtnRef` ref for focus management
    - Render a `<select>` element (BannerPositionSelector) with a disabled placeholder option and 8 `<option>` elements using `BANNER_POSITIONS` / `BANNER_POSITION_LABELS`; style with the same Tailwind classes as the existing `subscriptionType` select
    - Render `InlineSlotPreview` below the selector, passing `selectedPosition`, `previewImage`, `positionSlots`, `positionLoading`, `positionFallback`
    - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.6, 2.1_

  - [x] 6.2 Implement `handleBannerPositionChange` and slot fetch logic
    - On position change: update `bannerPosition` state
    - If `sponsorship?.championshipId` is present, set `positionLoading = true`, fetch `GET /api/ads/slots/:champId`, update `positionSlots` on success, set `positionFallback = true` on failure, always set `positionLoading = false`
    - _Requirements: 1.4, 2.1, 2.5, 8.4, 8.5_

  - [ ] 6.3 Update `validate()` and add "Preview Position" button
    - Add `if (!bannerPosition) e.bannerPosition = 'Please select a banner position'` to `validate()`
    - Add a "Preview Position" button distinct from the existing "Preview Ad" button; attach `ref={previewPositionBtnRef}`
    - Implement `handlePreviewPositionClick`: if no `bannerPosition`, set inline warning and return; otherwise open `BannerPositionModal`
    - Render `BannerPositionModal` with `isOpen={positionModalOpen}`, `onClose` handler that calls `setPositionModalOpen(false)` then `previewPositionBtnRef.current?.focus()`
    - _Requirements: 1.5, 3.1, 3.2, 3.5, 3.6_

  - [x] 6.4 Update `handlePaymentSuccess` and `SuccessModal` to include `bannerPosition`
    - Add `bannerPosition` to the request body in the `POST /api/payment/verify` fetch call inside `handlePaymentSuccess`
    - Update `SuccessModal` to accept a `bannerPosition` prop and render the position label (from `BANNER_POSITION_LABELS`) in the summary row when a position was selected
    - _Requirements: 7.1, 7.2, 7.3_

- [ ] 7. Final checkpoint — Ensure all tests pass
  - Ensure all tests pass, ask the user if questions arise.

## Notes

- Tasks marked with `*` are optional and can be skipped for faster MVP
- Each task references specific requirements for traceability
- `AdPreviewModal.jsx` and `SlotMockup.jsx` are **not modified** — the new "Preview Position" flow uses `BannerPositionModal` exclusively
- The 4 legacy slot IDs (`header`, `sidebar`, `content`, `footer`) are preserved in both `AdSlot.slotId` enum and `ALL_SLOT_IDS` for backward compatibility
- Property tests use **fast-check** (consistent with the project's existing Node/React stack)
- Checkpoints ensure incremental validation after each layer

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["2.1", "4.1"] },
    { "id": 2, "tasks": ["2.2", "2.3", "4.2", "4.3"] },
    { "id": 3, "tasks": ["2.4", "5.1"] },
    { "id": 4, "tasks": ["6.1"] },
    { "id": 5, "tasks": ["6.2", "6.3"] },
    { "id": 6, "tasks": ["6.4"] }
  ]
}
```
