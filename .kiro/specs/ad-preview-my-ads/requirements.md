# Requirements Document

## Introduction

This document specifies the requirements for the **Ad Preview & My Ads** feature of the kGamify Brand Portal. The feature introduces two tightly integrated capabilities:

1. **Live Ad Preview** — a "Preview Ad" button on `CreateAdPage` that opens a modal showing how the uploaded banner will appear across all four slot positions (Header Banner, Sidebar, Content Area, Footer Banner), with colour-coded slot availability.
2. **My Ads Page** — a new page reachable from the sidebar where sponsors can view all their ads grouped by status, perform lifecycle actions (preview, edit, renew, pause, resume, delete), and see per-ad analytics.

The implementation extends the existing React + Vite + Tailwind CSS frontend and Node.js / Express + MongoDB backend. It adds four new backend routes, a new `slotId` field on the `Ad` model, a new `AdSlot` model for slot inventory, and an `adExpiry` background job.

---

## Glossary

- **Ad**: A sponsored advertisement document stored in the `ads` MongoDB collection, owned by a sponsor user.
- **AdSlot**: A MongoDB document in the `ad_slots` collection representing one of the four fixed slot positions for a given championship.
- **AdPreviewModal**: The React modal component that renders a live preview of the ad creative across all four slot positions.
- **AdCard**: The React card component that displays a single ad's summary, analytics, and action buttons on the My Ads page.
- **MyAds_Page**: The React page component at `/my-ads` that lists all ads owned by the authenticated sponsor.
- **SlotMockup**: The React component that renders a visual representation of a single ad slot within a simulated page layout.
- **Expiry_Job**: The backend background job (`adExpiry`) that periodically moves expired ads to `Expired` status and releases their slots.
- **requireAuth**: The existing Express middleware that validates a JWT Bearer token and sets `req.user.email`.
- **ownerEmail**: The field on an `Ad` document that stores the email address of the sponsor who created the ad.
- **slotId**: A string field identifying one of the four slot positions: `header`, `sidebar`, `content`, or `footer`.
- **adStatus**: The lifecycle status field on an `Ad` document. Valid values: `Active`, `ACTIVE`, `Pending`, `Approved`, `Rejected`, `INACTIVE`, `Completed`, `Expired`.
- **Tab**: One of the five filter tabs on the My Ads page: `all`, `active`, `pending`, `expired`, `rejected`.

---

## Requirements

### Requirement 1: Live Ad Preview — Preview Button and Modal

**User Story:** As a sponsor, I want to click a "Preview Ad" button on the Create Ad page, so that I can see exactly how my banner will appear across all slot positions before submitting payment.

#### Acceptance Criteria

1. WHEN a user clicks "Preview Ad" and the form has a non-empty title and brand name, THE AdPreviewModal SHALL open and render the ad creative across all four slot positions (Header Banner, Sidebar, Content Area, Footer Banner).
2. IF a user clicks "Preview Ad" with an empty title or an empty brand name, THEN THE AdPreviewModal SHALL NOT open and THE System SHALL display an inline warning message "Fill in title and brand name to preview".
3. WHEN the AdPreviewModal opens and a championship is selected, THE AdPreviewModal SHALL fetch slot availability from `GET /api/ads/slots/:champId` and display the results.
4. IF the slot availability API call fails or returns a non-200 status, THEN THE AdPreviewModal SHALL open with all four slots shown as available and SHALL display a notice "Slot availability could not be loaded".
5. WHEN the AdPreviewModal is open, THE AdPreviewModal SHALL display an ad details panel containing the ad image, title, brand name, URL, championship name, slot name, subscription plan, start date, end date, and total price.
6. WHEN a user closes the AdPreviewModal by clicking the "Close" button or the backdrop, THE CreateAdPage form state SHALL be identical to its state before the modal was opened.

---

### Requirement 2: Live Ad Preview — Slot Colour Coding

**User Story:** As a sponsor, I want each slot in the preview to be colour-coded by availability, so that I can immediately see which slots are free, taken, or the one I have selected.

#### Acceptance Criteria

1. WHEN a slot's `isSelected` flag is `true`, THE SlotMockup SHALL render that slot with a blue border and a blue "Your Ad" badge.
2. WHEN a slot's `isBooked` flag is `true` and `isSelected` is `false`, THE SlotMockup SHALL render that slot with a red border and a red "Booked" badge.
3. WHEN a slot's `isAvailable` flag is `true` and `isSelected` is `false`, THE SlotMockup SHALL render that slot with a green border and a green "Available" badge.
4. THE SlotMockup SHALL apply exactly one colour state (blue, red, or green) to any given slot object. A slot SHALL NOT simultaneously display more than one colour state.

---

### Requirement 3: My Ads Page — Ad Listing and Status Tabs

**User Story:** As a sponsor, I want a dedicated My Ads page that shows all my ads grouped by status, so that I can quickly find and manage ads at any lifecycle stage.

#### Acceptance Criteria

1. WHEN a user navigates to `/my-ads`, THE MyAds_Page SHALL fetch all ads owned by the authenticated user from `GET /api/ads/my-ads` and render them as AdCard components.
2. THE MyAds_Page SHALL display five status tabs: All, Active, Pending, Expired, and Rejected.
3. WHEN a user selects the "All" tab, THE MyAds_Page SHALL display every ad returned by the API without filtering.
4. WHEN a user selects the "Active" tab, THE MyAds_Page SHALL display only ads where `adStatus` is `Active` or `ACTIVE`.
5. WHEN a user selects the "Pending" tab, THE MyAds_Page SHALL display only ads where `adStatus` is `Pending`.
6. WHEN a user selects the "Expired" tab, THE MyAds_Page SHALL display only ads where `adStatus` is `Expired`, `INACTIVE`, or `Completed`.
7. WHEN a user selects the "Rejected" tab, THE MyAds_Page SHALL display only ads where `adStatus` is `Rejected`.
8. THE MyAds_Page tab filter SHALL ensure that for any array of ads, the union of ads across the Active, Pending, Expired, and Rejected tabs equals the full set of ads in the All tab, with no ad appearing in more than one non-All tab.

---

### Requirement 4: My Ads Page — Analytics Summary

**User Story:** As a sponsor, I want to see an analytics summary at the top of My Ads, so that I can understand the overall performance of my advertising portfolio at a glance.

#### Acceptance Criteria

1. THE MyAds_Page SHALL display a summary section showing total impressions, total clicks, and active ad count computed from the fetched ads.
2. THE total impressions value SHALL equal the sum of `impressions` across all ads returned by the API.
3. THE total clicks value SHALL equal the sum of `clicks` across all ads returned by the API.
4. THE active ad count SHALL equal the count of ads where `adStatus` is `Active` or `ACTIVE`.

---

### Requirement 5: My Ads Page — Ad Card Display

**User Story:** As a sponsor, I want each ad card to show all relevant details and actions, so that I can understand the ad's status and take action without navigating away.

#### Acceptance Criteria

1. THE AdCard SHALL display the ad's banner thumbnail, championship name, slot name, subscription plan, payment status, start date, expiry date, impressions count, and clicks count.
2. THE AdCard SHALL display a status badge whose colour and label correspond to the ad's `adStatus` value according to the following mapping: `Active` / `ACTIVE` → green "Active"; `Pending` → yellow/amber "Pending"; `Expired` / `INACTIVE` / `Completed` → gray "Expired" / "Inactive" / "Completed"; `Rejected` → red "Rejected".
3. THE AdCard SHALL render a non-null status badge with a defined colour and label for every valid `adStatus` value (`Active`, `ACTIVE`, `Pending`, `Expired`, `INACTIVE`, `Completed`, `Rejected`, `Approved`). No valid status value SHALL result in a missing or unstyled badge.
4. WHEN an ad's `adStatus` is `Active` or `ACTIVE`, THE AdCard SHALL display a "Pause" action button.
5. WHEN an ad's `adStatus` is `INACTIVE`, THE AdCard SHALL display a "Resume" action button.
6. WHEN an ad's `adStatus` is `Expired` or `Completed`, THE AdCard SHALL display a "Renew" action button.
7. THE AdCard SHALL always display "Preview", "Edit", and "Delete" action buttons regardless of `adStatus`.

---

### Requirement 6: My Ads Page — Lifecycle Actions

**User Story:** As a sponsor, I want to pause, resume, and delete my ads from the My Ads page, so that I can manage my active campaigns without contacting support.

#### Acceptance Criteria

1. WHEN a user clicks "Pause" on an ad with `adStatus` `Active` or `ACTIVE`, THE System SHALL send `PUT /api/ads/:id` with `{ adStatus: 'INACTIVE' }` and, on success, update the AdCard's status badge to reflect the new status without a full page reload.
2. WHEN a user clicks "Resume" on an ad with `adStatus` `INACTIVE`, THE System SHALL send `PUT /api/ads/:id` with `{ adStatus: 'Active' }` and, on success, update the AdCard's status badge to reflect the new status without a full page reload.
3. WHEN a user clicks "Delete" on an ad, THE System SHALL display a confirmation dialog before proceeding.
4. WHEN a user confirms deletion, THE System SHALL send `DELETE /api/ads/:id` and, on success, remove the AdCard from the list and display a success toast.
5. WHEN a user cancels the deletion confirmation, THE System SHALL NOT send `DELETE /api/ads/:id` and the AdCard SHALL remain in the list.
6. IF `PUT /api/ads/:id` returns an error, THEN THE System SHALL display a toast "Failed to update ad status — please try again" and the AdCard's status badge SHALL revert to its previous value.
7. IF `DELETE /api/ads/:id` returns HTTP 403, THEN THE System SHALL display a toast "You do not have permission to delete this ad" and the AdCard SHALL remain in the list.
8. IF a user attempts to pause an ad whose `endDate` has already passed, THEN THE System SHALL display a toast indicating the ad cannot be paused and SHALL NOT change the ad's status.

---

### Requirement 7: My Ads Page — Error and Loading States

**User Story:** As a sponsor, I want clear feedback when the My Ads page fails to load, so that I know what went wrong and how to recover.

#### Acceptance Criteria

1. WHILE the My Ads page is fetching ads, THE MyAds_Page SHALL display a loading indicator.
2. IF `GET /api/ads/my-ads` returns a network error or a non-200 status, THEN THE MyAds_Page SHALL display an error message and a "Retry" button.
3. IF the JWT token is expired or absent when navigating to `/my-ads`, THEN THE System SHALL redirect the user to `/login`.

---

### Requirement 8: Sidebar Navigation

**User Story:** As a sponsor, I want a "See My Ads" link in the sidebar, so that I can navigate to the My Ads page from anywhere in the portal.

#### Acceptance Criteria

1. THE Sidebar SHALL include a navigation link labelled "See My Ads" that routes to `/my-ads`.
2. THE "See My Ads" link SHALL use an appropriate icon from `react-icons/fa6`.

---

### Requirement 9: Backend API — Slot Availability Route

**User Story:** As a frontend component, I need a slot availability endpoint, so that the Ad Preview modal can display accurate colour-coded slot status for a given championship.

#### Acceptance Criteria

1. THE System SHALL expose a `GET /api/ads/slots/:champId` route protected by the `requireAuth` middleware.
2. WHEN a valid numeric `champId` is provided, THE System SHALL return HTTP 200 with a JSON body `{ success: true, slots: [...] }` containing exactly four slot objects — one each for `header`, `sidebar`, `content`, and `footer`.
3. FOR ALL valid championship IDs, `GET /api/ads/slots/:champId` SHALL always return exactly four slot objects regardless of how many slots are currently booked.
4. WHEN a slot exists in the `ad_slots` collection, THE System SHALL set `isAvailable` to the logical negation of `isBooked` in the response.
5. WHEN a slot does not yet exist in the `ad_slots` collection for the given championship, THE System SHALL return that slot as available (`isAvailable: true`, `isBooked: false`, `bookedBy: null`).
6. IF `champId` is not a valid number, THEN THE System SHALL return HTTP 400 with `{ success: false, message: "champId must be a valid number" }`.

---

### Requirement 10: Backend API — My Ads Route

**User Story:** As a sponsor, I need a secure endpoint to retrieve all my ads, so that the My Ads page can display my advertising portfolio.

#### Acceptance Criteria

1. THE System SHALL expose a `GET /api/ads/my-ads` route protected by the `requireAuth` middleware.
2. WHEN a valid JWT token is provided, THE System SHALL return HTTP 200 with `{ success: true, ads: [...] }` containing only ads where `ownerEmail` matches `req.user.email`.
3. THE System SHALL return ads sorted by `createdAt` descending.
4. FOR ANY two authenticated users U1 and U2 with different emails, `GET /api/ads/my-ads` for U1 SHALL never return ads where `ownerEmail` equals U2's email.
5. IF a database error occurs, THEN THE System SHALL return HTTP 500 with `{ success: false, message: <error description> }`.

---

### Requirement 11: Backend API — Get Single Ad Route

**User Story:** As a sponsor, I need a secure endpoint to retrieve a single ad by ID, so that the preview and edit flows can load the full ad document.

#### Acceptance Criteria

1. THE System SHALL expose a `GET /api/ads/:id` route protected by the `requireAuth` middleware.
2. WHEN the ad exists and `ownerEmail` matches `req.user.email`, THE System SHALL return HTTP 200 with `{ success: true, ad: { ...full Ad document... } }`.
3. IF the ad does not exist, THEN THE System SHALL return HTTP 404 with `{ success: false, message: "Ad not found" }`.
4. IF `ownerEmail` does not match `req.user.email`, THEN THE System SHALL return HTTP 403 with `{ success: false, message: "Forbidden" }`.

---

### Requirement 12: Backend API — Update Ad Route

**User Story:** As a sponsor, I need a secure endpoint to update my ad's mutable fields, so that I can edit details and pause or resume the ad from the My Ads page.

#### Acceptance Criteria

1. THE System SHALL expose a `PUT /api/ads/:id` route protected by the `requireAuth` middleware.
2. WHEN the ad exists and `ownerEmail` matches `req.user.email`, THE System SHALL update only the fields `title`, `brandName`, `url`, `description`, and `adStatus` from the request body and return HTTP 200 with `{ success: true, ad: { ...updated Ad document... } }`.
3. THE System SHALL ignore all fields in `req.body` that are not in the allowlist `[title, brandName, url, description, adStatus]`. The fields `ownerEmail`, `championshipId`, `slotId`, `payment`, and `createdAt` SHALL remain unchanged in the database regardless of what values are supplied in the request body.
4. FOR ANY `PUT /api/ads/:id` request, the fields `ownerEmail`, `championshipId`, `slotId`, `payment`, and `createdAt` SHALL remain unchanged in the database.
5. IF `ownerEmail` does not match `req.user.email`, THEN THE System SHALL return HTTP 403 and SHALL NOT modify the ad document.
6. IF the ad does not exist, THEN THE System SHALL return HTTP 404.
7. IF a user attempts to set `adStatus` to a value other than `ACTIVE` or `INACTIVE` via this endpoint, THEN THE System SHALL reject the request with HTTP 400.

---

### Requirement 13: Backend API — Delete Ad Route

**User Story:** As a sponsor, I need a secure endpoint to delete my ad, so that I can remove campaigns I no longer want and free up the slot for other sponsors.

#### Acceptance Criteria

1. THE System SHALL expose a `DELETE /api/ads/:id` route protected by the `requireAuth` middleware.
2. WHEN the ad exists and `ownerEmail` matches `req.user.email`, THE System SHALL delete the ad document and return HTTP 200 with `{ success: true, message: "Ad deleted" }`.
3. WHEN the deleted ad has a non-null `slotId` and `championshipId`, THE System SHALL update the corresponding `AdSlot` document to set `isBooked: false`, `adId: null`, and `releasedAt` to the current timestamp.
4. FOR ANY ad with a non-null `slotId` and `championshipId`, after a successful `DELETE /api/ads/:id`, the corresponding `AdSlot` document SHALL have `isBooked: false` and `adId: null`.
5. IF `ownerEmail` does not match `req.user.email`, THEN THE System SHALL return HTTP 403 and SHALL NOT delete the ad document or modify any `AdSlot` document.
6. IF the ad does not exist, THEN THE System SHALL return HTTP 404.

---

### Requirement 14: Data Model — Ad Model Extension

**User Story:** As a backend developer, I need the Ad model to include a `slotId` field, so that each ad can be associated with a specific slot position and the expiry job can release the correct slot.

#### Acceptance Criteria

1. THE Ad model SHALL include a `slotId` field of type String with allowed values `header`, `sidebar`, `content`, `footer`, and `null`, defaulting to `null`, with a database index.
2. THE Ad model `adStatus` field SHALL include `Expired` as a valid enum value in addition to the existing values `ACTIVE`, `INACTIVE`, `Pending`, `Approved`, `Rejected`, `Active`, and `Completed`.

---

### Requirement 15: Data Model — AdSlot Model

**User Story:** As a backend developer, I need a new AdSlot model to track slot inventory per championship, so that the system can enforce one-ad-per-slot and display accurate availability in the preview.

#### Acceptance Criteria

1. THE System SHALL define an `AdSlot` MongoDB model stored in the `ad_slots` collection with fields: `slotId` (String, enum `header`/`sidebar`/`content`/`footer`, required), `championshipId` (Number, required, indexed), `adId` (ObjectId ref `Ad`, default null), `isBooked` (Boolean, default false, indexed), `bookedBy` (String, default null), `bookedAt` (Date, default null), and `releasedAt` (Date, default null).
2. THE AdSlot model SHALL enforce a compound unique index on `{ slotId: 1, championshipId: 1 }` to prevent duplicate slot records.
3. THE System SHALL prevent a slot from being booked by more than one ad simultaneously: when `isBooked` is `true`, exactly one `adId` SHALL be set on the `AdSlot` document.

---

### Requirement 16: Auto-Expiry Background Job

**User Story:** As a system operator, I want ads to expire automatically when their end date passes, so that expired ads stop appearing in the public championship view and their slots are freed for new bookings.

#### Acceptance Criteria

1. THE Expiry_Job SHALL run at a configurable interval defined by the `AD_EXPIRY_INTERVAL_MS` environment variable.
2. WHEN the Expiry_Job runs, THE Expiry_Job SHALL query for all ads where `adStatus` is `Active`, `ACTIVE`, or `Approved` and `endDate` is less than or equal to the current timestamp.
3. FOR EACH ad found by the query, THE Expiry_Job SHALL set `adStatus` to `Expired`.
4. FOR EACH expired ad with a non-null `slotId` and `championshipId`, THE Expiry_Job SHALL update the corresponding `AdSlot` document to set `isBooked: false`, `adId: null`, and `releasedAt` to the current timestamp.
5. FOR ANY ad where `endDate <= now` and `adStatus` is `Active`, `ACTIVE`, or `Approved`, after the next Expiry_Job run, THE ad's `adStatus` SHALL be `Expired` and its slot (if any) SHALL have `isBooked: false`.
6. WHEN the Expiry_Job processes one or more ads, THE Expiry_Job SHALL log the count of expired ads.

---

### Requirement 17: Security — Authentication and Ownership

**User Story:** As a system operator, I want all new ad management routes to require authentication and enforce ownership, so that sponsors can only view and modify their own ads.

#### Acceptance Criteria

1. THE System SHALL require a valid JWT Bearer token for all five new routes: `GET /api/ads/slots/:champId`, `GET /api/ads/my-ads`, `GET /api/ads/:id`, `PUT /api/ads/:id`, and `DELETE /api/ads/:id`.
2. IF a request to any of the five new routes is made without a valid JWT token, THEN THE System SHALL return HTTP 401.
3. FOR ANY authenticated user U and any ad A where `A.ownerEmail` does not equal `U.email`, calls to `PUT /api/ads/A._id` and `DELETE /api/ads/A._id` SHALL always return HTTP 403 and SHALL NOT modify or delete the ad document.
4. THE `PUT /api/ads/:id` handler SHALL use an explicit allowlist of mutable fields and SHALL ignore all other fields in `req.body` to prevent mass-assignment attacks.
5. THE `adStatus` values accepted by `PUT /api/ads/:id` for sponsor-initiated updates SHALL be restricted to `ACTIVE` and `INACTIVE`. Sponsors SHALL NOT be able to self-approve or self-activate sponsorship ads via this endpoint.
6. THE `GET /api/ads/slots/:champId` route SHALL require authentication to prevent unauthenticated enumeration of slot booking data.

---

### Requirement 18: UI/UX — Responsive Layout and Visual Polish

**User Story:** As a sponsor, I want the My Ads page and Ad Preview modal to look polished and work on all screen sizes, so that I can manage my ads from any device.

#### Acceptance Criteria

1. THE MyAds_Page SHALL render correctly on mobile (≤ 640 px), tablet (641 px – 1024 px), and desktop (> 1024 px) viewports using a responsive grid layout.
2. THE AdPreviewModal SHALL support smooth open and close CSS transitions.
3. THE AdCard SHALL display a banner thumbnail using the stored `creativeImageDataUrl`; when no image is available, THE AdCard SHALL display a placeholder icon.
4. THE MyAds_Page SHALL display an empty-state message when no ads match the selected tab filter.
