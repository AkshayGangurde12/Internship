# Implementation Plan: Sponsorship Timeline Booking

## Overview

Implement the Dynamic Championship Sponsorship Timeline Booking System. The work is split into 6 tasks that can be executed in dependency order: backend API endpoints first, then the frontend components, then route wiring, and finally property-based tests.

## Tasks

- [x] 1. Implement Timeline API endpoint
  - Add `getChampionshipTimeline(req, res)` to `backend/controllers/championshipController.js`
    - Validate `req.params.id` is a finite number; return 400 `{ success: false, message: 'Invalid championship ID' }` if not
    - Query `Championship.findOne({ championship_id: id })`; return 404 `{ success: false, message: 'Championship not found' }` if null
    - Query `Ad.find({ championshipId: id, adStatus: { $in: ['Pending', 'Approved', 'Active'] } }).select('startDate endDate adStatus ownerEmail')`
    - Compute `isExpired: ad.endDate < new Date()` for each ad in the result
    - Return 200 `{ success: true, data: { championship_name, category, start_date, end_date, segments } }`
  - Add route `GET /championships/:id/timeline` to `backend/routes/championshipRoutes.js`
    - Import `getChampionshipTimeline` from the controller
    - Add `router.get('/:id/timeline', requireAuth, getChampionshipTimeline)` using the inline `requireAuth` pattern from `ads.js`
  - **Validates**: Requirements 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 9.1

- [x] 2. Implement Availability Check API endpoint
  - Create `backend/controllers/sponsorshipController.js` exporting `checkAvailability(req, res)`
    - Validate `championshipId`, `startDate`, `endDate` are present in request body; return 400 if any missing
    - Parse `startDate` and `endDate` as `Date` objects; return 400 if either is an invalid date
    - Return 400 `{ success: false, message: 'startDate must be before endDate' }` if `proposedStart >= proposedEnd`
    - Query `Ad.find({ championshipId, adStatus: { $in: ['Pending', 'Approved', 'Active'] }, endDate: { $gte: now }, startDate: { $lt: proposedEnd }, endDate: { $gt: proposedStart } })`
    - Return 200 `{ available: true }` when no conflicts found
    - Return 200 `{ available: false, conflicts: [{ startDate, endDate, adStatus, ownerEmail }] }` when conflicts exist
  - Create `backend/routes/sponsorships.js` mounting `POST /check-availability` → `checkAvailability` with `requireAuth`
  - Add `app.use('/api/sponsorships', require('./routes/sponsorships'))` to `backend/server.js`
  - **Validates**: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 10.1, 10.2, 10.3, 10.4, 10.5

- [x] 3. Implement SponsorshipTimeline component
  - Create `src/components/SponsorshipTimeline.jsx` as a pure presentational component
    - Accept props: `startDate`, `endDate`, `segments`, `previewStart`, `previewEnd`, `loading`
    - When `loading` is true, render a pulsing skeleton bar (`animate-pulse bg-gray-200 rounded-full h-8 w-full`)
    - Implement `toPercent(date, champStart, champDuration)` helper returning `((date - champStart) / champDuration) * 100`
    - Implement `subtractRanges(champStart, champEnd, bookedRanges)` to compute available gaps between booked ranges
    - Implement `hasPreviewConflict(previewStart, previewEnd, segments)` returning true when preview overlaps any non-expired segment
    - Render a `position: relative` container div (`h-8 rounded-full overflow-hidden bg-gray-100`)
    - Render each available range as an absolutely positioned green block (`bg-green-400`)
    - Render each non-expired segment as an absolutely positioned red block (`bg-red-400`)
    - Render each expired segment as an absolutely positioned gray block (`bg-gray-400`)
    - Add `title` attribute to each block with `"startDate → endDate"` for native browser tooltip
    - When both `previewStart` and `previewEnd` are set and `previewStart < previewEnd`, render a blue semi-transparent live preview block (`bg-blue-400 opacity-70 absolute z-10`)
    - Add `ring-2 ring-red-500` to the preview block when `hasPreviewConflict` returns true
    - Render start and end date labels below the bar
    - Render a legend row: green swatch "Available", red swatch "Booked", gray swatch "Expired", blue swatch "Your Selection"
  - **Validates**: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 4.6, 4.7, 6.1, 6.2, 6.3, 6.4, 6.5, 9.2, 9.4

- [x] 4. Implement SponsorBookingPage component
  - Create `src/components/SponsorBookingPage.jsx`
    - Use `useParams` to read `championshipId` and `useLocation` to read optional nav state as fallback for championship name/dates
    - On mount, fetch `GET /api/championships/:id/timeline` with Bearer token from `localStorage.getItem('authToken')`
    - Manage state: `timelineData`, `loading`, `error`, `startDate`, `endDate`, `dateErrors`, `confirming`, `conflictError`
    - Render loading spinner while fetching; render error state with Retry button on failure; render descriptive message when championship not found (404)
    - Render championship header showing name, category, and date range
    - Render `<SponsorshipTimeline>` passing `timelineData.segments`, `previewStart={startDate}`, `previewEnd={endDate}`, `loading`
    - Render DateRangePicker section with two `<input type="date">` fields
      - Set `min` on start date input to `timelineData.start_date`; set `max` to `timelineData.end_date`
      - Set `min` on end date input to `startDate || timelineData.start_date`; set `max` to `timelineData.end_date`
      - Display inline validation errors for out-of-range dates or invalid order
    - Render "Confirm Booking" button (disabled when `confirming` is true or dates are invalid)
    - On confirm: validate dates client-side, call `POST /api/sponsorships/check-availability` with Bearer token
      - On `{ available: false }`: set `conflictError` with conflict date ranges; do NOT navigate
      - On `{ available: true }`: call `navigate('/ads', { state: { fromSponsorship: true, championshipId, championshipName, category, startDate, endDate } })`
      - On network error: show error message and re-enable confirm button
    - Render "Cancel" button that calls `navigate('/championship')`
    - Render red conflict error banner when `conflictError` is set
  - **Validates**: Requirements 1.2, 1.3, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 7.1, 7.2, 7.3, 7.4, 7.5, 7.6, 8.1, 8.2, 8.3, 8.4

- [ ] 5. Register route and update ChampionshipPage navigation
  - Add `/sponsorship/:championshipId` route to `src/App.jsx`
    - Import `SponsorBookingPage` from `./components/SponsorBookingPage`
    - Add `<Route path="/sponsorship/:championshipId" element={<SponsorBookingPage />} />` inside the nested `<Routes>` block alongside existing routes
  - Update `handleSponsorshipBooking` in `src/components/ChampionshipPage.jsx`
    - Change `navigate('/ads', { state: { fromSponsorship: true, ... } })` to `navigate(\`/sponsorship/${champ.championship_id}\`, { state: { championshipName: champ.championship_name, category: champ.category, startDate: champ.start_date, endDate: champ.end_date } })`
  - **Validates**: Requirements 1.1, 1.4

- [~] 6. Write property-based tests
  - Verify `fast-check` is listed in `backend/package.json` devDependencies; add it if missing
  - Create `backend/tests/timeline.pbt.test.js`
    - **Property: Overlap Rule Symmetry** — for any two random date ranges A and B, `overlap(A, B) === overlap(B, A)` (validates Requirements 3.6, 10.1)
    - **Property: Expired Booking Exclusion** — for any ad with `endDate < now`, the availability check logic never includes it in conflicts regardless of proposed range (validates Requirements 9.3, 10.2)
    - **Property: Adjacent ranges do not overlap** — ranges that share only an endpoint (`A.end === B.start`) are NOT considered overlapping (validates Requirement 3.6)
    - **Property: Availability scoped per championship** — ads with a different `championshipId` never appear as conflicts for a given championship (validates Requirement 10.4)
    - **Property: Live Preview Visibility Invariant** — `hasPreviewConflict` returns false for any expired segment regardless of date overlap (validates Requirements 5.5, 6.5)
    - **Property: toPercent boundary values** — `toPercent(champStart, champStart, duration) === 0` and `toPercent(champEnd, champStart, duration) === 100` for any valid positive duration (validates Requirement 4.1)
    - **Property: Navigation State Completeness** — for any valid `timelineData` and date selection, the state object passed to navigate contains all six required fields (`fromSponsorship`, `championshipId`, `championshipName`, `category`, `startDate`, `endDate`) with non-null values (validates Requirements 8.1, 8.2)
  - **Validates**: Requirements 3.6, 4.1, 5.5, 6.5, 8.1, 8.2, 9.3, 10.1, 10.2, 10.4

## Task Dependency Graph

```json
{
  "waves": [
    { "wave": 1, "tasks": ["1", "2", "3"] },
    { "wave": 2, "tasks": ["4"] },
    { "wave": 3, "tasks": ["5"] },
    { "wave": 4, "tasks": ["6"] }
  ]
}
```

Tasks 1, 2, and 3 are independent and can be implemented in parallel (wave 1). Task 4 depends on Tasks 1, 2, and 3 (wave 2). Task 5 depends on Task 4 (wave 3). Task 6 depends on Tasks 1, 2, and 3 being complete (wave 4).

## Notes

- No new npm packages are required for the main feature. `fast-check` is needed only for Task 6 (tests) and may already be present.
- The `requireAuth` middleware is defined inline in `backend/routes/ads.js`. For Tasks 1 and 2, copy the same pattern (JWT Bearer check using `jsonwebtoken` and `process.env.JWT_SECRET`) rather than creating a shared middleware file, to stay consistent with the existing codebase.
- `CreateAdPage.jsx` already handles `location.state.fromSponsorship` and renders the championship context banner — no changes needed to that file.
- The `subtractRanges` helper in `SponsorshipTimeline.jsx` must sort booked ranges by start date before computing gaps to ensure correct available block computation.
- All date comparisons in the backend use JavaScript `Date` objects. The `Championship` model stores `start_date` and `end_date` as strings — parse them with `new Date()` when computing `isExpired` or doing comparisons.
