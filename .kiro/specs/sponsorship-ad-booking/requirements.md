# Requirements Document

## Introduction

This document defines the requirements for the **Sponsorship Ad Creation & Booking Flow** feature of the kGamify Brand Portal. The feature delivers a complete end-to-end journey: a sponsor clicks "Book Me as Sponsor" on a championship row, fills in an ad creation form (title, description, brand name, campaign details, media upload, championship selection), proceeds to a payment step, and — after successful payment — the advertisement is automatically submitted and saved to the selected championship's database record. The submitted ad then appears on both the Championship Dashboard and the Sponsor Dashboard, displays a lifecycle status (Pending → Approved / Rejected → Active → Completed), and allows admins to update that status in real time.

The implementation builds on the existing React + Vite frontend and Node.js / Express + MongoDB backend. It extends the existing `Ad` model, `Championship` model, and `POST /api/payment/verify` route without modifying any external API integrations.

---

## Glossary

- **Ad_Creation_Form**: The modal or page (extending the existing `CreateAdPage.jsx`) that a sponsor fills in to create a new advertisement.
- **Ad_Status**: The lifecycle state of a submitted advertisement. Valid values: `Pending`, `Approved`, `Rejected`, `Active`, `Completed`.
- **Advertisement**: A MongoDB document stored in the `ads` collection, extended with sponsorship-specific fields.
- **Championship**: A MongoDB document stored in the `championships` collection, representing a single esports/sports event.
- **Championship_Dashboard**: The view at `/championship` rendered by `ChampionshipPage.jsx` that lists all championships and their associated sponsor ads.
- **Payment_API**: The existing Express route handlers at `POST /api/payment/create-order` and `POST /api/payment/verify` in `backend/routes/payment.js`.
- **Sponsor_Dashboard**: The authenticated sponsor's personal dashboard (e.g., `DashboardMain.jsx` or a dedicated ads list view) that shows all ads owned by the logged-in sponsor.
- **Sponsorship_Booking**: The act of a sponsor paying for and submitting an advertisement linked to a specific championship.
- **Ad_Submission**: The automatic creation and persistence of an `Advertisement` document in MongoDB immediately after a successful payment.
- **Admin**: An authenticated user with elevated privileges who can update `Ad_Status` values from the dashboard.
- **PRICING**: The existing ad subscription pricing: DAILY ₹100/day (1–30 days), WEEKLY ₹600/week (1–12 weeks), MONTHLY ₹2000/month (1–12 months), as defined in `backend/routes/payment.js` and `CreateAdPage.jsx`.

---

## Requirements

### Requirement 1: Open Ad Creation Form from Championship List

**User Story:** As a sponsor, I want to click "Book Me as Sponsor" on a championship row and see an ad creation form, so that I can create and submit an advertisement for that specific championship.

#### Acceptance Criteria

1. WHEN a sponsor clicks the "Book Me as Sponsor" button on a championship row in `ChampionshipPage`, THE Championship_Dashboard SHALL open the `Ad_Creation_Form` pre-populated with the selected championship's `championship_id`, `championship_name`, `category`, `start_date`, and `end_date`.
2. WHILE a championship's `sponsorship_status` is not `'Booked'`, THE Championship_Dashboard SHALL render the "Book Me as Sponsor" button for that row.
3. WHEN a championship's `sponsorship_status` is `'Booked'`, THE Championship_Dashboard SHALL display "Already Booked" text in place of the button for that row.
4. IF the championship list fetch fails, THEN THE Championship_Dashboard SHALL display an error message and a "Retry" button that re-triggers the fetch.
5. WHEN the `Ad_Creation_Form` is opened from a championship row, THE Ad_Creation_Form SHALL display the championship name and category as read-only context fields so the sponsor knows which event they are booking.

---

### Requirement 2: Ad Creation Form Fields

**User Story:** As a sponsor, I want to fill in all relevant advertisement details in a single form, so that my ad contains complete and accurate information before payment.

#### Acceptance Criteria

1. THE Ad_Creation_Form SHALL provide an input field for the ad title (text, required).
2. THE Ad_Creation_Form SHALL provide a textarea for the ad description (text, optional).
3. THE Ad_Creation_Form SHALL provide an input field for the brand name (text, required).
4. THE Ad_Creation_Form SHALL provide an input field for campaign details / destination URL (URL format, required).
5. THE Ad_Creation_Form SHALL provide a file upload control that accepts image files (JPEG, PNG, GIF, WebP) and video files (MP4, WebM) for the ad creative.
6. THE Ad_Creation_Form SHALL display a live preview of the uploaded image creative in the existing mobile-preview panel.
7. THE Ad_Creation_Form SHALL provide a subscription plan selector (DAILY / WEEKLY / MONTHLY) and a duration input, using the existing PRICING configuration.
8. THE Ad_Creation_Form SHALL provide a start date picker for the ad run period.
9. WHEN a sponsor selects a plan, duration, and start date, THE Ad_Creation_Form SHALL compute and display the total price and expiry date in real time.
10. WHEN the championship context is pre-filled, THE Ad_Creation_Form SHALL display the championship name and dates as read-only fields and SHALL NOT allow the sponsor to change the linked championship.
11. IF a required field (title, brand name, or URL) is empty when the sponsor attempts to proceed to payment, THEN THE Ad_Creation_Form SHALL display an inline validation error for each missing field and SHALL NOT open the payment modal.
12. IF the uploaded file exceeds 10 MB, THEN THE Ad_Creation_Form SHALL display an error message "File size must be under 10 MB" and SHALL NOT accept the file.

---

### Requirement 3: Payment Flow

**User Story:** As a sponsor, I want to complete payment after filling in my ad details, so that my advertisement is only submitted once payment is confirmed.

#### Acceptance Criteria

1. WHEN a sponsor clicks "Pay & Submit Ad" with all required fields valid, THE Ad_Creation_Form SHALL open the demo payment modal showing the computed total price.
2. WHEN the demo payment modal is open, THE Ad_Creation_Form SHALL disable the "Pay & Submit Ad" button and show a loading indicator to prevent duplicate submissions.
3. WHEN the sponsor completes the demo payment flow successfully, THE Payment_API SHALL be called at `POST /api/payment/create-order` followed by `POST /api/payment/verify` using the existing demo payment integration in `backend/routes/payment.js`.
4. WHEN `POST /api/payment/verify` is called with a `championshipId` in the request body, THE Payment_API SHALL create the `Advertisement` document with `Ad_Status` set to `'Pending'` and link it to the specified championship by setting `Ad.championshipId`.
5. IF the payment modal is cancelled by the sponsor before completion, THEN THE Ad_Creation_Form SHALL restore the form to its pre-payment state without creating any `Advertisement` document.
6. IF `POST /api/payment/verify` returns an error, THEN THE Ad_Creation_Form SHALL display an error toast message with the failure reason and SHALL NOT navigate away from the form.

---

### Requirement 4: Automatic Ad Submission After Payment

**User Story:** As a sponsor, I want my advertisement to be automatically saved to the selected championship's database after successful payment, so that I do not need to take any additional action.

#### Acceptance Criteria

1. WHEN `POST /api/payment/verify` succeeds and a `championshipId` is present in the request body, THE Payment_API SHALL persist an `Advertisement` document in the `ads` collection containing: `ownerEmail`, `title`, `description`, `brandName`, `campaignUrl`, `creativeImageDataUrl`, `subscriptionType`, `durationValue`, `totalPrice`, `startDate`, `endDate`, `championshipId`, `adStatus: 'Pending'`, and `payment` sub-document (paymentId, orderId, amount, paymentStatus, paymentSignature).
2. WHEN the `Advertisement` document is created, THE Payment_API SHALL set `Ad.championshipId` to the `championshipId` from the request body, establishing a traceable link between the ad and the championship.
3. WHEN the `Advertisement` document is created, THE Payment_API SHALL return `{ success: true, ad }` with HTTP 201 so the frontend can display the confirmation.
4. IF the `Advertisement` document creation fails after payment verification, THEN THE Payment_API SHALL return HTTP 500 with a descriptive error message and SHALL NOT leave a partial record without a payment sub-document.

---

### Requirement 5: Ad Visibility on Championship Dashboard

**User Story:** As a platform visitor, I want to see submitted sponsor ads on the Championship Dashboard, so that I am aware of current and upcoming sponsors for each championship.

#### Acceptance Criteria

1. WHEN `GET /api/championship-ads/:champId` is called, THE Championship_Ads_API SHALL return all `Advertisement` documents where `championshipId` equals the requested `champId` and `adStatus` is not `'Rejected'`.
2. THE Championship_Ads_API SHALL return each ad with at minimum: `_id`, `title`, `brandName`, `campaignUrl`, `description`, `creativeImageDataUrl`, `adStatus`, `impressions`, and `clicks`.
3. THE Championship_Ads_API SHALL be publicly accessible without a Bearer token.
4. WHEN no ads exist for the requested `champId`, THE Championship_Ads_API SHALL return HTTP 200 with an empty `ads` array.
5. WHEN `ChampionshipPage` renders a championship row that has associated ads, THE Championship_Dashboard SHALL display a count or indicator of active sponsor ads for that championship.

---

### Requirement 6: Ad Visibility on Sponsor Dashboard

**User Story:** As a sponsor, I want to see all my submitted advertisements and their current statuses on my dashboard, so that I can track the progress of my campaigns.

#### Acceptance Criteria

1. WHEN an authenticated sponsor navigates to the Sponsor_Dashboard, THE Sponsor_Dashboard SHALL display all `Advertisement` documents where `ownerEmail` matches the logged-in sponsor's email, ordered by `createdAt` descending.
2. THE Sponsor_Dashboard SHALL display for each ad: title, brand name, championship name (if linked), subscription plan, total price, start date, end date, and current `Ad_Status`.
3. THE Sponsor_Dashboard SHALL render the `Ad_Status` as a color-coded badge: Pending (amber), Approved (blue), Rejected (red), Active (green), Completed (gray).
4. WHEN an `Advertisement` has `adStatus: 'Active'`, THE Sponsor_Dashboard SHALL also display the ad's `impressions` and `clicks` metrics.
5. WHEN the Sponsor_Dashboard mounts, THE Sponsor_Dashboard SHALL call `GET /api/ads` with the sponsor's Bearer token to fetch the latest ad list.

---

### Requirement 7: Ad Status Lifecycle

**User Story:** As a sponsor, I want to see the current status of my advertisement at all times, so that I know whether my ad is pending review, approved, live, or completed.

#### Acceptance Criteria

1. THE Advertisement SHALL support the following `Ad_Status` values: `Pending`, `Approved`, `Rejected`, `Active`, `Completed`.
2. WHEN an `Advertisement` is first created after successful payment, THE Payment_API SHALL set `adStatus` to `'Pending'`.
3. WHEN an admin updates an `Advertisement`'s status to `'Approved'`, THE system SHALL allow a subsequent transition to `'Active'` or `'Completed'`.
4. WHEN an admin updates an `Advertisement`'s status to `'Rejected'`, THE system SHALL prevent further status transitions for that ad.
5. THE Ad model SHALL enforce that `adStatus` is one of the five valid values: `Pending`, `Approved`, `Rejected`, `Active`, `Completed`.

---

### Requirement 8: Admin Status Management

**User Story:** As an admin, I want to update the status of any advertisement directly from the dashboard, so that I can approve, reject, or mark ads as active or completed without leaving the platform.

#### Acceptance Criteria

1. WHEN an admin calls `PATCH /api/ads/:adId/status` with a valid `adStatus` value and a valid admin Bearer token, THE Ads_API SHALL update the `adStatus` field of the specified `Advertisement` document and return the updated document.
2. WHEN `PATCH /api/ads/:adId/status` is called with an invalid `adStatus` value (not one of the five valid values), THE Ads_API SHALL return HTTP 400 with a descriptive validation error.
3. WHEN `PATCH /api/ads/:adId/status` is called without a valid Bearer token, THE Ads_API SHALL return HTTP 401.
4. IF the `adId` does not correspond to any `Advertisement` in the database, THEN THE Ads_API SHALL return HTTP 404 with a descriptive error message.
5. WHEN an admin updates an `Advertisement`'s `adStatus`, THE Ads_API SHALL return the updated `Advertisement` document so the frontend can reflect the change immediately without a separate fetch.

---

### Requirement 9: Real-Time Status Reflection for Sponsors

**User Story:** As a sponsor, I want to see the updated advertisement status immediately after an admin changes it, so that I always have an accurate view of my campaign's state.

#### Acceptance Criteria

1. WHEN the Sponsor_Dashboard is visible and an admin updates an `Advertisement`'s `adStatus`, THE Sponsor_Dashboard SHALL reflect the updated status within one page refresh or polling cycle.
2. WHEN a sponsor refreshes the Sponsor_Dashboard, THE Sponsor_Dashboard SHALL fetch the latest ad list from `GET /api/ads` and re-render all status badges with current values.
3. WHEN an `Advertisement`'s `adStatus` changes to `'Approved'`, THE Sponsor_Dashboard SHALL update the status badge from amber (Pending) to blue (Approved) without requiring a full page reload after the next data fetch.
4. WHEN an `Advertisement`'s `adStatus` changes to `'Rejected'`, THE Sponsor_Dashboard SHALL display the red "Rejected" badge and optionally display a note that the ad will not be shown publicly.

---

### Requirement 10: Success Confirmation and UX Feedback

**User Story:** As a sponsor, I want clear confirmation and feedback at every step of the booking process, so that I know my actions have been completed successfully.

#### Acceptance Criteria

1. WHEN a sponsorship booking is successfully completed (payment verified and ad saved), THE Ad_Creation_Form SHALL display a success modal showing: ad title, championship name, subscription plan, total price paid, and a note that the ad is "Pending Review".
2. WHEN a sponsor closes the success modal, THE system SHALL navigate to the Sponsor_Dashboard so the sponsor can see their new ad in the list.
3. WHEN any API call is in progress within the `Ad_Creation_Form`, THE system SHALL display a loading spinner and disable interactive controls to prevent duplicate submissions.
4. WHEN a required field validation fails, THE Ad_Creation_Form SHALL display an inline error message adjacent to the failing field using red text.
5. WHEN a payment is cancelled by the sponsor (demo modal dismissed), THE system SHALL display an informational message "Payment cancelled" and restore the form to its pre-payment state.
6. WHEN a booking request is rejected due to a server error, THE system SHALL display an error message with the failure reason so the sponsor can retry or contact support.
7. IF the championship list fetch on `ChampionshipPage` fails, THEN THE Championship_Dashboard SHALL display a user-friendly error message and a "Retry" button.

---

### Requirement 11: Data Integrity and Validation

**User Story:** As a platform operator, I want all advertisement data to be validated and stored correctly, so that the database remains consistent and the platform operates reliably.

#### Acceptance Criteria

1. THE Payment_API SHALL validate that `championshipId`, `title`, `brandName`, `campaignUrl`, `subscriptionType`, `durationValue`, and `startDate` are all present and non-empty before creating an `Advertisement` document.
2. WHEN `subscriptionType` is not one of `'DAILY'`, `'WEEKLY'`, or `'MONTHLY'`, THE Payment_API SHALL return HTTP 400 with the message "Invalid subscriptionType".
3. WHEN `startDate` is not a valid ISO date string, THE Payment_API SHALL return HTTP 400 with the message "startDate must be a valid date".
4. THE Payment_API SHALL compute `endDate` and `totalPrice` server-side using the existing PRICING configuration and SHALL NOT trust client-supplied values for these fields.
5. WHEN an `Advertisement` is created, THE Payment_API SHALL store the `payment` sub-document with `paymentStatus: 'SUCCESS'` only after the demo payment flow completes successfully.
6. THE Ad model SHALL be extended with the fields `title` (String, required), `brandName` (String, required), `championshipId` (Number, default null, indexed), and `adStatus` extended to include `'Pending'`, `'Approved'`, `'Rejected'`, `'Active'`, `'Completed'`.
