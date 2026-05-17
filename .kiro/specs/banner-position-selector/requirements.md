# Requirements Document

## Introduction

This feature adds a **Banner Position** selector to the Create New Ad page (`CreateAdPage.jsx`). It expands the existing four-slot ad placement model (`header`, `sidebar`, `content`, `footer`) to eight named positions that map to specific zones in the championship page layout. When a user selects a position, an inline visual slot preview immediately highlights the chosen area within a miniature championship page diagram — no modal required. A separate "Preview Position" button opens the existing `AdPreviewModal` with the selected position rendered and the uploaded creative placed inside the correct slot. The selected `bannerPosition` value is persisted to MongoDB alongside the ad record and accepted by the payment verification route.

---

## Glossary

- **BannerPosition**: One of eight named placement zones: `header-banner`, `header-left`, `header-right`, `content-left`, `content-right`, `sidebar-left`, `sidebar-right`, `footer-banner`.
- **BannerPositionSelector**: The dropdown/select control on `CreateAdPage` that lets the user choose a `BannerPosition`.
- **InlineSlotPreview**: The visual diagram rendered directly on `CreateAdPage` (not in a modal) that highlights the selected `BannerPosition` within a schematic championship page layout.
- **PreviewPositionModal**: The existing `AdPreviewModal` component, extended to render the selected `BannerPosition` slot with the uploaded creative image.
- **Ad**: The Mongoose document stored in the `ads` collection (`backend/models/Ad.js`).
- **AdSlot**: The Mongoose document stored in the `ad_slots` collection (`backend/models/AdSlot.js`).
- **PaymentVerifyRoute**: The `POST /api/payment/verify` endpoint in `backend/routes/payment.js` that creates the `Ad` document after a successful payment.
- **SlotMockup**: The existing React component (`src/components/SlotMockup.jsx`) that renders a single slot card with colour-coded availability.
- **CreateAdPage**: The React component at `src/components/CreateAdPage.jsx` where the user fills in ad details and submits.

---

## Requirements

### Requirement 1: Banner Position Dropdown

**User Story:** As a sponsor, I want to select a specific banner position from a dropdown on the Create New Ad page, so that I can control exactly where my ad appears in the championship page layout.

#### Acceptance Criteria

1. THE `BannerPositionSelector` SHALL render a `<select>` element on `CreateAdPage` containing exactly eight options: `Header Banner`, `Header Left`, `Header Right`, `Content Left`, `Content Right`, `Sidebar Left`, `Sidebar Right`, and `Footer Banner`.
2. THE `BannerPositionSelector` SHALL map each display label to a canonical `BannerPosition` value: `header-banner`, `header-left`, `header-right`, `content-left`, `content-right`, `sidebar-left`, `sidebar-right`, `footer-banner`.
3. WHEN the page first loads, THE `BannerPositionSelector` SHALL display a placeholder prompt (e.g., "Select a position") with no `BannerPosition` pre-selected.
4. WHEN the user selects an option, THE `BannerPositionSelector` SHALL update the form state to reflect the chosen `BannerPosition` immediately.
5. IF the user clicks the submit button without selecting a `BannerPosition`, THEN THE `CreateAdPage` SHALL immediately display an inline validation error message adjacent to the `BannerPositionSelector`, regardless of whether the user has previously interacted with the dropdown.
6. THE `BannerPositionSelector` SHALL be styled consistently with the existing form controls on `CreateAdPage` using Tailwind CSS utility classes.

---

### Requirement 2: Inline Slot Preview

**User Story:** As a sponsor, I want to see an instant visual preview of where my ad will appear on the championship page as soon as I pick a position, so that I can make an informed placement decision without opening a separate modal.

#### Acceptance Criteria

1. WHEN the user selects a `BannerPosition`, THE `InlineSlotPreview` SHALL render immediately on `CreateAdPage` below the `BannerPositionSelector`, without requiring any additional user action.
2. THE `InlineSlotPreview` SHALL display a schematic diagram of the championship page layout showing all eight `BannerPosition` zones as distinct, labelled regions.
3. WHEN a `BannerPosition` is selected, THE `InlineSlotPreview` SHALL apply a distinct colour highlight (e.g., orange or blue border and background tint) to the selected zone and render the remaining zones in a neutral, de-emphasised style.
4. WHEN the user uploads a creative image and a `BannerPosition` is selected, THE `InlineSlotPreview` SHALL render a thumbnail of the uploaded image inside the highlighted zone.
5. WHEN the user changes the selected `BannerPosition`, THE `InlineSlotPreview` SHALL update the highlighted zone within 100 ms of the selection change, with a smooth CSS transition.
6. WHILE no `BannerPosition` is selected, THE `InlineSlotPreview` SHALL render all eight zones in a neutral style with no zone highlighted.
7. THE `InlineSlotPreview` SHALL be responsive: on viewports narrower than 768 px, THE `InlineSlotPreview` SHALL stack the layout zones vertically and remain fully readable.

---

### Requirement 3: Preview Position Button and Modal

**User Story:** As a sponsor, I want to open a full modal preview that shows my uploaded creative rendered inside the selected banner slot, so that I can see a realistic representation of the final ad placement before paying.

#### Acceptance Criteria

1. THE `CreateAdPage` SHALL render a "Preview Position" button that is distinct from the existing "Preview Ad" button.
2. WHEN the user clicks "Preview Position" and a `BannerPosition` has been selected, THE `CreateAdPage` SHALL open the `PreviewPositionModal`.
3. WHEN the `PreviewPositionModal` opens, THE `PreviewPositionModal` SHALL display the championship page slot grid with the selected `BannerPosition` zone highlighted and the uploaded creative image rendered inside that zone.
4. WHEN the `PreviewPositionModal` opens and no creative image has been uploaded, THE `PreviewPositionModal` SHALL display a placeholder graphic inside the selected zone.
5. IF the user clicks "Preview Position" without selecting a `BannerPosition`, THEN THE `CreateAdPage` SHALL display an inline warning message and SHALL NOT open the `PreviewPositionModal`.
6. WHEN the user closes the `PreviewPositionModal`, THE `CreateAdPage` SHALL return focus to the "Preview Position" button.
7. THE `PreviewPositionModal` SHALL be accessible: it SHALL set `role="dialog"`, `aria-modal="true"`, and an `aria-label` describing the preview content.

---

### Requirement 4: Backend — Ad Model Schema Extension

**User Story:** As a developer, I want the Ad model to store the selected banner position, so that the placement data is persisted and available for rendering and reporting.

#### Acceptance Criteria

1. THE `Ad` Mongoose schema SHALL include a `bannerPosition` field of type `String` with an enum restricted to the eight canonical `BannerPosition` values plus `null`.
2. THE `bannerPosition` field SHALL default to `null` to preserve backward compatibility with existing `Ad` documents that pre-date this feature.
3. THE `Ad` Mongoose schema SHALL retain the existing `slotId` field unchanged so that legacy ad documents and existing queries are unaffected.
4. WHEN a new `Ad` document is created with a valid `bannerPosition` value, THE `Ad` model SHALL persist that value to MongoDB without error.
5. WHEN a new `Ad` document is created without a `bannerPosition` value, THE `Ad` model SHALL store `null` for `bannerPosition`.

---

### Requirement 5: Backend — AdSlot Model Schema Extension

**User Story:** As a developer, I want the AdSlot model to support the eight new banner positions, so that slot availability tracking works correctly for the expanded position set.

#### Acceptance Criteria

1. THE `AdSlot` Mongoose schema SHALL extend the `slotId` enum to include all eight canonical `BannerPosition` values in addition to the existing four values (`header`, `sidebar`, `content`, `footer`).
2. THE existing compound unique index on `{ slotId, championshipId }` in the `AdSlot` schema SHALL remain in place after the enum extension.
3. WHEN an `AdSlot` document is created with one of the eight new `BannerPosition` values as `slotId`, THE `AdSlot` model SHALL persist the document without a validation error.

---

### Requirement 6: Backend — Payment Verify Route Extension

**User Story:** As a developer, I want the payment verification route to accept and save the selected banner position, so that the Ad document created after payment includes the correct placement data.

#### Acceptance Criteria

1. WHEN the `PaymentVerifyRoute` receives a request body containing a `bannerPosition` field with a valid `BannerPosition` value, THE `PaymentVerifyRoute` SHALL include that value when creating the `Ad` document.
2. WHEN the `PaymentVerifyRoute` receives a request body without a `bannerPosition` field, THE `PaymentVerifyRoute` SHALL create the `Ad` document with `bannerPosition` set to `null`.
3. IF the `PaymentVerifyRoute` receives a `bannerPosition` value that is not one of the eight canonical values and is not `null`, THEN THE `PaymentVerifyRoute` SHALL return HTTP 400 with a descriptive error message and SHALL NOT create an `Ad` document.
4. THE `PaymentVerifyRoute` SHALL pass the `bannerPosition` value to `Ad.create()` alongside all existing fields without altering the existing payment, sponsorship, or subscription logic.

---

### Requirement 7: Frontend — Form Submission with Banner Position

**User Story:** As a sponsor, I want the banner position I selected to be included when I submit and pay for my ad, so that the backend stores the correct placement.

#### Acceptance Criteria

1. WHEN the user completes the payment flow and `handlePaymentSuccess` is called, THE `CreateAdPage` SHALL include the selected `bannerPosition` value in the request body sent to `POST /api/payment/verify`.
2. WHEN `bannerPosition` is `null` (no position selected), THE `CreateAdPage` SHALL either omit the `bannerPosition` field from the request body or send it as `null`; both representations are acceptable and the `PaymentVerifyRoute` SHALL handle both identically.
3. WHEN the `PaymentVerifyRoute` returns a successful response, THE `CreateAdPage` SHALL display the `SuccessModal` with the `bannerPosition` label shown in the summary if a position was selected.

---

### Requirement 8: Slot Availability API Extension

**User Story:** As a developer, I want the slot availability endpoint to return availability data for all eight banner positions, so that the frontend can show accurate booking status in the inline preview and modal.

#### Acceptance Criteria

1. THE `GET /api/ads/slots/:champId` endpoint SHALL return availability data for all eight `BannerPosition` values when queried for a championship.
2. WHEN an `AdSlot` document does not exist in MongoDB for a given `BannerPosition` and `championshipId`, THE endpoint SHALL treat that position as available (`isBooked: false`, `isAvailable: true`).
3. THE response shape for each slot entry SHALL include `slotId`, `label`, `isBooked`, `isAvailable`, and `bookedBy` fields, consistent with the existing four-slot response format.
4. THE `InlineSlotPreview` SHALL use the availability data returned by `GET /api/ads/slots/:champId` to colour-code each zone when a `championshipId` is present in the form context.
5. IF the `GET /api/ads/slots/:champId` request fails or returns a non-200 response, THEN THE `InlineSlotPreview` SHALL fall back to showing all eight zones as available and SHALL display a non-blocking warning notice.

---

### Requirement 9: Responsive Design and Animations

**User Story:** As a sponsor using any device, I want the banner position selector and inline preview to look polished and work correctly on all screen sizes, so that the experience is consistent whether I'm on desktop or mobile.

#### Acceptance Criteria

1. THE `BannerPositionSelector` and `InlineSlotPreview` SHALL render without horizontal overflow on viewports from 320 px to 1920 px wide.
2. WHEN the selected `BannerPosition` changes, THE `InlineSlotPreview` SHALL apply a CSS transition of 150 ms or less to the highlight colour change.
3. WHEN the `PreviewPositionModal` opens, THE `PreviewPositionModal` SHALL animate in using a scale and opacity transition consistent with the existing `AdPreviewModal` animation style.
4. THE `InlineSlotPreview` layout SHALL use CSS Grid or Flexbox to reflect the relative positions of the eight zones (header spanning full width, left/right pairs side by side, footer spanning full width).
5. ON viewports narrower than 768 px, THE `InlineSlotPreview` SHALL collapse the side-by-side zone pairs into a single-column stack.
