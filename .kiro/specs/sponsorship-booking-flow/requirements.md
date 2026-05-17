# Requirements Document

## Introduction

This document defines the requirements for the Sponsorship Booking Flow feature of the kGamify Brand Portal. The feature adds a complete end-to-end sponsorship booking journey: a user browsing the Championship List clicks "Book Me as Sponsor", selects a pricing plan on a dedicated booking page, fills in ad details on the existing Create Ad page (pre-filled with sponsorship context), pays via Razorpay, and receives a booking confirmation. The backend persists a `SponsorshipBooking` document, links the created `Ad` to the championship, and updates the championship's sponsorship status. A public API endpoint serves active championship ads to the sidebar. The flow prevents overbooking and duplicate bookings at both the frontend and backend layers.

---

## Glossary

- **ChampionshipPage**: The React component at `/championship` that lists all championships fetched from the external kGamify API.
- **SponsorBookingPage**: The new React component at `/sponsor-booking/:champId` that displays sponsorship availability and plan selection for a specific championship.
- **CreateAdPage**: The existing React component at `/ads/create` that handles ad creation and Razorpay payment, extended to accept sponsorship context.
- **BookingConfirmationModal**: A new modal component displayed after a successful sponsorship booking.
- **Sponsorship_API**: The Express route handler for `GET /api/sponsorships/:champId` and `POST /api/sponsorships/book`.
- **Championship_Ads_API**: The Express route handler for `GET /api/championship-ads/:champId`.
- **Payment_API**: The existing Express route handlers for `POST /api/payment/create-order` and `POST /api/payment/verify`, extended to handle sponsorship fields.
- **SponsorshipBooking**: The MongoDB document model stored in the `sponsorship_bookings` collection.
- **Championship**: The MongoDB document model stored in the `championships` collection.
- **Ad**: The existing MongoDB document model stored in the `ads` collection.
- **Slot**: A single sponsorship position for a championship. Each championship has a configurable total number of slots (default: 5).
- **Sponsorship_Context**: The React Router navigation state passed from `SponsorBookingPage` to `CreateAdPage`, containing championship and plan details.
- **PRICING**: The server-side and client-side pricing configuration: DAILY ₹100/day (1–30 days), WEEKLY ₹500/week (1–12 weeks), MONTHLY ₹1500/month (1–3 months).

---

## Requirements

### Requirement 1: Book Sponsor Button Navigation

**User Story:** As a brand advertiser, I want to click "Book Me as Sponsor" on a championship row, so that I am taken to a dedicated sponsorship booking page for that championship.

#### Acceptance Criteria

1. WHEN a user clicks the "Book Me as Sponsor" button on a championship row, THE ChampionshipPage SHALL navigate to `/sponsor-booking/:champId` using React Router, passing championship details (id, name, category, startDate, endDate) as router state.
2. WHILE a championship's `sponsorship_status` is not `'Booked'`, THE ChampionshipPage SHALL render the "Book Me as Sponsor" button for that row.
3. WHEN a championship's `sponsorship_status` is `'Booked'`, THE ChampionshipPage SHALL display "Already Booked" text in place of the button for that row.
4. WHEN a sponsorship booking is confirmed, THE ChampionshipPage SHALL re-fetch the championship list from `GET /api/championships` to reflect the updated `sponsorship_status`.
5. IF the championship list fetch fails, THEN THE ChampionshipPage SHALL display an error message and a "Retry" button that re-triggers the fetch.

---

### Requirement 2: Sponsorship Availability API

**User Story:** As a brand advertiser, I want to see real-time slot availability and pricing for a championship, so that I can make an informed booking decision.

#### Acceptance Criteria

1. WHEN `GET /api/sponsorships/:champId` is called with a valid `champId` and a valid Bearer token, THE Sponsorship_API SHALL return a JSON response containing `championshipId`, `championshipName`, `category`, `startDate`, `endDate`, `totalSlots`, `bookedSlots`, `availableSlots`, `isExpired`, `isFull`, `userAlreadyBooked`, and a `plans` array with DAILY, WEEKLY, and MONTHLY entries.
2. THE Sponsorship_API SHALL compute `availableSlots` as `totalSlots` minus the count of `SponsorshipBooking` documents with `championshipId` equal to the requested id and `sponsorshipStatus` equal to `'ACTIVE'`.
3. WHEN the championship's `end_date` is earlier than the current server time, THE Sponsorship_API SHALL return `isExpired: true`, `availableSlots: 0`, and HTTP status 410.
4. WHEN `availableSlots` is zero and the championship has not expired, THE Sponsorship_API SHALL return `isFull: true` and HTTP status 423.
5. WHEN the authenticated user has an existing `SponsorshipBooking` with `sponsorshipStatus: 'ACTIVE'` for the requested championship, THE Sponsorship_API SHALL return `userAlreadyBooked: true` and HTTP status 409.
6. WHEN `GET /api/sponsorships/:champId` is called without a valid Bearer token, THE Sponsorship_API SHALL return HTTP status 401.
7. IF the `champId` does not correspond to any championship in the database, THEN THE Sponsorship_API SHALL return HTTP status 404 with a descriptive error message.

---

### Requirement 3: SponsorBookingPage Component

**User Story:** As a brand advertiser, I want a clear booking page that shows availability and lets me choose a sponsorship plan, so that I can proceed to create my ad with the right context.

#### Acceptance Criteria

1. WHEN `SponsorBookingPage` mounts, THE SponsorBookingPage SHALL call `GET /api/sponsorships/:champId` using the `champId` from the URL parameter and display a loading spinner until the response is received.
2. WHEN availability data is loaded, THE SponsorBookingPage SHALL display plan cards for DAILY, WEEKLY, and MONTHLY options, each showing the unit price, duration range, and a duration input.
3. WHEN a user selects a plan and enters a valid duration, THE SponsorBookingPage SHALL compute and display the sponsorship price as `unitPrice × duration`.
4. WHEN `isFull` is `true` in the availability response, THE SponsorBookingPage SHALL disable all plan cards, hide the "Continue to Create Ad" button, and display a red "All Slots Full" badge.
5. WHEN `isExpired` is `true` in the availability response, THE SponsorBookingPage SHALL disable all plan cards, hide the "Continue to Create Ad" button, and display an amber "Sponsorship Closed" badge.
6. WHEN `userAlreadyBooked` is `true` in the availability response, THE SponsorBookingPage SHALL disable all plan cards, hide the "Continue to Create Ad" button, and display a blue "Already Booked by You" badge.
7. IF the `GET /api/sponsorships/:champId` call fails with a network or server error, THEN THE SponsorBookingPage SHALL display an error message and a "Retry" button.
8. WHEN a user clicks "Cancel", THE SponsorBookingPage SHALL navigate back to `/championship`.

---

### Requirement 4: Navigate to Create Ad Page with Sponsorship Context

**User Story:** As a brand advertiser, I want to be taken to the ad creation page with my sponsorship details pre-filled, so that I do not have to re-enter information I already provided.

#### Acceptance Criteria

1. WHEN a user clicks "Continue to Create Ad" on `SponsorBookingPage`, THE SponsorBookingPage SHALL navigate to `/ads/create` using React Router, passing a `Sponsorship_Context` object in router state containing `championshipId`, `championshipName`, `selectedPlan`, `selectedDuration`, `sponsorshipPrice`, `sponsorshipStartDate`, and `sponsorshipEndDate`.
2. WHEN the "Continue to Create Ad" button is clicked without a plan selected, THE SponsorBookingPage SHALL prevent navigation and display a validation message prompting the user to select a plan.
3. WHEN the "Continue to Create Ad" button is clicked with an invalid duration (outside the plan's min/max range), THE SponsorBookingPage SHALL prevent navigation and display a validation message with the allowed range.

---

### Requirement 5: CreateAdPage Dynamic Sponsorship Flow

**User Story:** As a brand advertiser, I want the ad creation form to be pre-filled with my sponsorship context and guide me through the remaining fields, so that I can complete my booking efficiently.

#### Acceptance Criteria

1. WHEN `CreateAdPage` mounts with a `Sponsorship_Context` in `location.state`, THE CreateAdPage SHALL auto-fill the championship name, selected plan, duration, and computed price fields and render them as read-only.
2. WHILE `CreateAdPage` is in sponsorship mode, THE CreateAdPage SHALL allow the user to enter a URL, ad description, and upload a banner image.
3. WHEN a user submits the ad form in sponsorship mode, THE CreateAdPage SHALL call `GET /api/sponsorships/:champId` to re-validate slot availability before initiating the Razorpay payment flow.
4. IF the re-validation call returns `isFull: true` or `isExpired: true`, THEN THE CreateAdPage SHALL abort the payment flow, display a toast notification explaining the reason, and navigate back to `SponsorBookingPage`.
5. WHEN `CreateAdPage` is used without sponsorship context (standard ad creation), THE CreateAdPage SHALL behave identically to its current implementation with no changes to the existing flow.

---

### Requirement 6: Available Slot Validation and Overbooking Prevention

**User Story:** As a platform operator, I want the system to prevent overbooking and duplicate sponsorships, so that each championship slot is sold to exactly one advertiser.

#### Acceptance Criteria

1. WHEN `POST /api/sponsorships/book` is called and a `SponsorshipBooking` with `sponsorshipStatus: 'ACTIVE'` already exists for the same `userId` and `championshipId`, THE Sponsorship_API SHALL return HTTP status 409 with `code: 'ALREADY_BOOKED'` and reject the request without creating a new document.
2. WHEN `POST /api/sponsorships/book` is called and the count of active bookings for the championship equals `totalSlots`, THE Sponsorship_API SHALL return HTTP status 409 with `code: 'SLOTS_FULL'` and reject the request.
3. WHEN `POST /api/sponsorships/book` is called and the championship's `end_date` is in the past, THE Sponsorship_API SHALL return HTTP status 410 with `code: 'EXPIRED'` and reject the request.
4. THE Sponsorship_API SHALL perform slot availability and duplicate checks server-side on every booking request, regardless of the client-reported availability state.
5. WHEN a race condition causes a slot to be taken between the user's plan selection and the booking submission, THE Sponsorship_API SHALL detect the conflict via the server-side re-validation and return HTTP status 409 with `code: 'SLOTS_FULL'`.

---

### Requirement 7: Save Sponsorship Booking

**User Story:** As a brand advertiser, I want my sponsorship booking to be saved after successful payment, so that my ad is linked to the championship and my slot is reserved.

#### Acceptance Criteria

1. WHEN `POST /api/payment/verify` is called with valid Razorpay signature fields and a `championshipId` in the request body, THE Payment_API SHALL, after verifying the signature, create an `Ad` document, create a `SponsorshipBooking` document, and update the `Championship` document in a single logical operation.
2. WHEN a `SponsorshipBooking` is created, THE Sponsorship_API SHALL persist the document with fields: `championshipId`, `userId` (ownerEmail), `adId`, `selectedPlan`, `duration`, `totalPrice`, `bookingDate`, `sponsorshipStatus: 'ACTIVE'`, `sponsorshipStart`, `sponsorshipEnd`, and `payment` (paymentId, orderId, amount, paymentStatus, paymentSignature).
3. WHEN a `SponsorshipBooking` is created, THE Sponsorship_API SHALL update the linked `Ad` document by setting `Ad.championshipId` to the booked `championshipId`.
4. WHEN the number of active `SponsorshipBooking` documents for a championship reaches `totalSlots`, THE Sponsorship_API SHALL update `Championship.sponsorship_status` to `'Booked'`.
5. IF payment verification fails (invalid Razorpay signature), THEN THE Payment_API SHALL return HTTP status 400 and SHALL NOT create any `Ad` or `SponsorshipBooking` document.
6. WHEN `POST /api/sponsorships/book` is called without a valid Bearer token, THE Sponsorship_API SHALL return HTTP status 401.

---

### Requirement 8: Update Championship Page After Booking

**User Story:** As a brand advertiser, I want to see the updated championship status immediately after booking, so that I know my sponsorship is confirmed.

#### Acceptance Criteria

1. WHEN a sponsorship booking is successfully confirmed, THE CreateAdPage SHALL display a `BookingConfirmationModal` containing the booking reference, championship name, selected plan, duration, total price, and payment ID.
2. WHEN a user closes the `BookingConfirmationModal`, THE CreateAdPage SHALL navigate to `/championship`.
3. WHEN a user clicks "View Championships" in the `BookingConfirmationModal`, THE CreateAdPage SHALL navigate to `/championship`.
4. WHEN `ChampionshipPage` mounts after a booking, THE ChampionshipPage SHALL re-fetch the championship list so that the newly booked championship reflects `sponsorship_status: 'Booked'` and shows "Already Booked" in its row.

---

### Requirement 9: Dynamic Sidebar Ads

**User Story:** As a platform visitor, I want to see active sponsor ads in the sidebar for a championship, so that I am aware of current sponsors.

#### Acceptance Criteria

1. WHEN `GET /api/championship-ads/:champId` is called, THE Championship_Ads_API SHALL return all `Ad` documents where `championshipId` equals the requested `champId` and `adStatus` equals `'ACTIVE'`.
2. WHEN an `Ad` document has `adStatus: 'INACTIVE'`, THE Championship_Ads_API SHALL exclude it from the response regardless of its `championshipId`.
3. THE Championship_Ads_API SHALL return each ad with at minimum: `_id`, `url`, `description`, `creativeImageDataUrl`, `impressions`, and `clicks`.
4. THE Championship_Ads_API SHALL be publicly accessible without a Bearer token.
5. WHEN no active ads exist for the requested `champId`, THE Championship_Ads_API SHALL return HTTP status 200 with an empty `ads` array.

---

### Requirement 10: Professional UX Features

**User Story:** As a brand advertiser, I want professional loading states, toast notifications, a confirmation modal, and clear duplicate-booking prevention, so that the booking experience feels polished and trustworthy.

#### Acceptance Criteria

1. WHEN any API call is in progress within `SponsorBookingPage` or `CreateAdPage`, THE system SHALL display a loading spinner and disable interactive controls to prevent duplicate submissions.
2. WHEN a sponsorship booking is successfully completed, THE system SHALL display a success toast notification with the message "Sponsorship booked successfully!".
3. WHEN a payment is cancelled by the user (Razorpay modal dismissed), THE system SHALL display an informational toast "Payment cancelled" and restore the form to its pre-payment state without creating any booking.
4. WHEN a booking request is rejected due to a duplicate booking, THE system SHALL display a toast notification with the message "You have already booked a sponsorship for this championship."
5. WHEN a booking request is rejected due to all slots being full, THE system SHALL display a toast notification with the message "All sponsorship slots are full. Please try another championship."
6. WHEN the Razorpay payment flow is initiated, THE CreateAdPage SHALL load the Razorpay checkout.js script dynamically if it is not already present in the DOM, using the `VITE_RAZORPAY_KEY_ID` environment variable for the key.
7. WHEN `computeSponsorshipPrice` is called with a valid plan identifier and a valid duration, THE system SHALL return a total price equal to the plan's `unitPrice` multiplied by `duration`.
8. IF a payment fails after the Razorpay order is created but before verification, THEN THE system SHALL NOT create a `SponsorshipBooking` document and SHALL display an error toast with the failure reason.
