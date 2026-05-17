# Requirements Document

## Introduction

The Dynamic Championship Sponsorship Timeline Booking System enables brand sponsors to visually browse and book sponsorship slots for championships. Instead of fixed predefined slots, users manually pick custom start/end dates on a visual timeline that shows booked, available, and expired ranges per championship. After confirming a date range, users are navigated to the existing CreateAdPage with the championship and dates pre-filled. The system prevents overlapping bookings and automatically treats past bookings as expired.

The feature integrates with the existing React+Vite frontend (Tailwind CSS), Node/Express backend, and MongoDB database. It reuses the existing `Ad` model (with `championshipId`, `startDate`, `endDate`, `adStatus` fields) and the existing `Championship` model.

## Glossary

- **SponsorBookingPage**: The new page component that displays a championship's timeline and hosts the date range picker and booking confirmation flow.
- **SponsorshipTimeline**: The visual timeline component that renders color-coded blocks representing booked, available, and expired date ranges within a championship's duration.
- **DateRangePicker**: The UI control that allows a user to select a custom start date and end date for a sponsorship booking.
- **Timeline_Block**: A single colored segment on the SponsorshipTimeline representing a contiguous date range with a specific status (available, booked, or expired).
- **Live_Preview**: A temporary, visually distinct block shown on the SponsorshipTimeline representing the user's currently selected but unconfirmed date range.
- **Championship**: An event with a defined `start_date` and `end_date` stored in the `championships` MongoDB collection.
- **Sponsorship_Ad**: An `Ad` document in MongoDB with a non-null `championshipId` and `adStatus` of `Pending`, `Approved`, or `Active`.
- **Expired_Booking**: A Sponsorship_Ad whose `endDate` is before the current date and time.
- **Available_Range**: A contiguous date range within a championship's duration that is not covered by any active or pending Sponsorship_Ad.
- **Overlap**: A condition where a proposed booking's date range intersects with an existing Sponsorship_Ad's date range for the same championship.
- **Timeline_API**: The backend endpoint `GET /api/championships/:id/timeline` that returns the championship details and all its sponsorship segments.
- **Availability_API**: The backend endpoint `POST /api/sponsorships/check-availability` that validates a proposed date range against existing bookings for a championship.
- **System**: The Dynamic Championship Sponsorship Timeline Booking System as a whole.

---

## Requirements

### Requirement 1: Sponsor Booking Page Navigation

**User Story:** As a brand sponsor, I want to navigate to a dedicated booking page for a specific championship, so that I can view its timeline and book a sponsorship slot.

#### Acceptance Criteria

1. THE System SHALL provide a route `/sponsorship/:championshipId` that renders the SponsorBookingPage component.
2. WHEN a user navigates to `/sponsorship/:championshipId`, THE SponsorBookingPage SHALL fetch and display the championship's name, category, start date, and end date.
3. IF the `championshipId` route parameter does not correspond to a valid championship, THEN THE SponsorBookingPage SHALL display a descriptive error message to the user and SHALL NOT display any championship data.
4. THE SponsorBookingPage SHALL be accessible from the existing ChampionshipPage by providing a "Book Sponsorship" action for each listed championship.

---

### Requirement 2: Timeline API

**User Story:** As a developer, I want a backend endpoint that returns a championship's timeline data, so that the frontend can render the visual timeline accurately.

#### Acceptance Criteria

1. THE Timeline_API SHALL accept a numeric `id` path parameter corresponding to a championship's `championship_id`.
2. WHEN a valid `id` is provided, THE Timeline_API SHALL return the championship's `championship_name`, `category`, `start_date`, and `end_date`.
3. WHEN a valid `id` is provided, THE Timeline_API SHALL return an array of booking segments, where each segment contains `startDate`, `endDate`, `adStatus`, and `ownerEmail`.
4. THE Timeline_API SHALL include only Sponsorship_Ads with `adStatus` of `Pending`, `Approved`, or `Active` in the returned segments.
5. IF the `id` does not match any championship, THEN THE Timeline_API SHALL return a 404 status with a descriptive error message.
6. IF the `id` is not a valid number, THEN THE Timeline_API SHALL return a 400 status with a descriptive error message.

---

### Requirement 3: Availability Check API

**User Story:** As a developer, I want a backend endpoint that validates a proposed date range for a championship, so that the frontend can prevent overlapping bookings before submission.

#### Acceptance Criteria

1. THE Availability_API SHALL accept `championshipId`, `startDate`, and `endDate` in the request body.
2. WHEN the proposed date range does not overlap with any existing Sponsorship_Ad for the given championship, THE Availability_API SHALL return a 200 response with `{ available: true }`.
3. WHEN the proposed date range overlaps with one or more existing Sponsorship_Ads for the given championship, THE Availability_API SHALL return a 200 response with `{ available: false }` and include the conflicting segments.
4. IF `championshipId`, `startDate`, or `endDate` is missing from the request body, THEN THE Availability_API SHALL return a 400 status with a descriptive error message.
5. IF `startDate` is not before `endDate`, THEN THE Availability_API SHALL return a 400 status with a descriptive error message.
6. THE Availability_API SHALL use the overlap rule: a conflict exists when `existingStart < proposedEnd AND existingEnd > proposedStart`.

---

### Requirement 4: Visual Sponsorship Timeline Component

**User Story:** As a brand sponsor, I want to see a color-coded visual timeline of a championship's booking status, so that I can quickly identify available date ranges.

#### Acceptance Criteria

1. THE SponsorshipTimeline SHALL render a horizontal bar spanning the full duration from the championship's `start_date` to its `end_date`.
2. THE SponsorshipTimeline SHALL render Timeline_Blocks with green color for Available_Ranges.
3. THE SponsorshipTimeline SHALL render Timeline_Blocks with red color for date ranges covered by Sponsorship_Ads with `adStatus` of `Pending`, `Approved`, or `Active` where `endDate` is on or after the current date.
4. THE SponsorshipTimeline SHALL render Timeline_Blocks with gray color for Expired_Bookings (Sponsorship_Ads whose `endDate` is before the current date).
5. THE SponsorshipTimeline SHALL display a date label or tooltip on each Timeline_Block showing its start and end dates.
6. THE SponsorshipTimeline SHALL display a legend identifying the color coding for available, booked, and expired states.
7. WHEN timeline data is loading, THE SponsorshipTimeline SHALL display a loading indicator.

---

### Requirement 5: Date Range Picker

**User Story:** As a brand sponsor, I want to select a custom start and end date for my sponsorship, so that I can book exactly the period I need.

#### Acceptance Criteria

1. THE DateRangePicker SHALL provide separate input controls for selecting a start date and an end date.
2. THE DateRangePicker SHALL restrict selectable start dates to dates on or after the championship's `start_date`.
3. THE DateRangePicker SHALL restrict selectable end dates to dates on or before the championship's `end_date`.
4. THE DateRangePicker SHALL enforce that the selected end date is after the selected start date.
5. WHEN both a start date and an end date are selected, THE DateRangePicker SHALL trigger the Live_Preview to appear on the SponsorshipTimeline.
6. WHEN only one of start date or end date is selected (partial selection), THE SponsorshipTimeline SHALL hide the Live_Preview block.
6. THE DateRangePicker SHALL display a validation error message when the selected dates fall outside the championship's duration.
7. THE DateRangePicker SHALL display a validation error message when the selected end date is not after the selected start date.

---

### Requirement 6: Live Preview on Timeline

**User Story:** As a brand sponsor, I want to see my selected date range previewed on the timeline before I confirm, so that I can visually verify my booking before committing.

#### Acceptance Criteria

1. WHEN a user selects both a start date and an end date in the DateRangePicker, THE SponsorshipTimeline SHALL render a Live_Preview block overlaid on the timeline at the corresponding position.
2. THE Live_Preview block SHALL be visually distinct from booked and available blocks, using a blue color and semi-transparent styling.
3. WHEN the user changes the selected dates, THE SponsorshipTimeline SHALL update the Live_Preview block in real time without requiring a page reload.
4. WHEN the Live_Preview block overlaps with a booked or expired Timeline_Block, THE SponsorBookingPage SHALL display a visual conflict indicator on the timeline.
5. WHEN the user clears either the start date or end date (partial selection), THE SponsorshipTimeline SHALL hide the Live_Preview block.

---

### Requirement 7: Overlap Validation Before Confirmation

**User Story:** As a brand sponsor, I want the system to prevent me from booking a date range that conflicts with an existing booking, so that I don't accidentally create an invalid reservation.

#### Acceptance Criteria

1. WHEN a user attempts to confirm a booking, THE System SHALL call the Availability_API to validate the selected date range against existing bookings for the championship.
2. IF the Availability_API returns `{ available: false }`, THEN THE SponsorBookingPage SHALL display an error message identifying the conflict and SHALL NOT navigate to the CreateAdPage.
3. IF the Availability_API returns `{ available: true }`, THEN THE SponsorBookingPage SHALL proceed to navigate to the CreateAdPage with the booking details pre-filled.
4. THE System SHALL prevent confirming a booking when the selected start date is before the championship's `start_date`.
5. THE System SHALL prevent confirming a booking when the selected end date is after the championship's `end_date`.
6. IF navigation to the CreateAdPage fails due to a technical error, THEN THE SponsorBookingPage SHALL display an error message and allow the user to manually retry the confirmation.

---

### Requirement 8: Navigation to CreateAdPage with Pre-filled Data

**User Story:** As a brand sponsor, I want to be taken directly to the ad creation form with my championship and dates already filled in, so that I don't have to re-enter information I already provided.

#### Acceptance Criteria

1. WHEN a user confirms a valid booking on the SponsorBookingPage, THE System SHALL navigate to the `/ads` route (CreateAdPage) using React Router's `navigate` with `location.state`.
2. THE System SHALL pass `fromSponsorship: true`, `championshipId`, `championshipName`, `category`, `startDate`, and `endDate` in the navigation state.
3. WHEN the CreateAdPage receives navigation state with `fromSponsorship: true`, THE CreateAdPage SHALL pre-fill the start date field with the provided `startDate`.
4. WHEN the CreateAdPage receives navigation state with `fromSponsorship: true`, THE CreateAdPage SHALL display the championship context banner showing the championship name, category, and selected date range.

---

### Requirement 9: Auto-Expiry of Bookings

**User Story:** As a brand sponsor, I want expired bookings to be visually distinguished and treated as available for re-booking, so that the timeline accurately reflects current availability.

#### Acceptance Criteria

1. THE Timeline_API SHALL classify a Sponsorship_Ad as expired when its `endDate` is before the current server date and time at the time of the API request.
2. THE SponsorshipTimeline SHALL render expired segments in gray, visually distinct from active booked segments (red) and available ranges (green).
3. THE Availability_API SHALL NOT treat Expired_Bookings as conflicts when checking availability for a proposed date range.
4. WHEN computing Available_Ranges for the SponsorshipTimeline, THE System SHALL treat date ranges covered only by Expired_Bookings as available (green). Date ranges where active and expired bookings overlap SHALL be treated as booked (red).

---

### Requirement 10: Overlap Prevention Per Championship

**User Story:** As a system administrator, I want the backend to enforce that no two active sponsorship bookings overlap for the same championship, so that the integrity of the booking system is maintained.

#### Acceptance Criteria

1. THE Availability_API SHALL scope overlap checks to a single championship identified by `championshipId`.
2. THE Availability_API SHALL consider only Sponsorship_Ads with `adStatus` of `Pending`, `Approved`, or `Active` and `endDate` on or after the current date when checking for overlaps.
3. WHEN two or more proposed bookings for the same championship have overlapping date ranges, THE Availability_API SHALL return `{ available: false }` for the second and subsequent requests.
4. THE Availability_API SHALL allow bookings for different championships to have overlapping date ranges, as overlap prevention is scoped per championship.
5. THE Availability_API SHALL ignore Sponsorship_Ads whose `adStatus` is not one of `Pending`, `Approved`, or `Active` when performing overlap detection.
