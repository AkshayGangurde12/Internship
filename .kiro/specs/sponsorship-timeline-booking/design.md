# Design Document: Sponsorship Timeline Booking

## Overview

This feature introduces a visual, timeline-driven sponsorship booking experience for the Brand Portal. Instead of jumping directly to the ad creation form, sponsors first land on a dedicated `SponsorBookingPage` that renders a color-coded horizontal timeline for a specific championship. They pick a custom date range, see a live preview block on the timeline, and confirm availability before being navigated to the existing `CreateAdPage` with all context pre-filled.

The implementation reuses the existing `Ad` model (no new MongoDB collection), extends the `Championship` controller with two new endpoints, and adds two new React components. No new npm packages are required.

---

## Architecture

### High-Level Component Tree

```
App.jsx
├── /championship              → ChampionshipPage.jsx        (modified: navigate to /sponsorship/:id)
├── /sponsorship/:championshipId → SponsorBookingPage.jsx    (new)
│     ├── SponsorshipTimeline.jsx                            (new)
│     └── DateRangePicker (inline, no external lib)
└── /ads                       → CreateAdPage.jsx            (unchanged — already handles fromSponsorship state)
```

### Data Flow

```mermaid
graph TD
    A[ChampionshipPage] -->|navigate /sponsorship/:id| B[SponsorBookingPage]
    B -->|GET /api/championships/:id/timeline| C[Timeline API]
    C -->|query Ad + Championship| D[(MongoDB)]
    D -->|segments + championship info| C
    C -->|TimelineData| B
    B -->|user selects dates| E[DateRangePicker]
    E -->|startDate + endDate| F[SponsorshipTimeline live preview]
    B -->|POST /api/sponsorships/check-availability| G[Availability API]
    G -->|query Ad| D
    G -->|available: true/false| B
    B -->|navigate /ads + state| H[CreateAdPage]
```

### Request / Response Sequence

```mermaid
sequenceDiagram
    participant U as User
    participant CP as ChampionshipPage
    participant SBP as SponsorBookingPage
    participant BE as Backend
    participant DB as MongoDB
    participant CAP as CreateAdPage

    U->>CP: Click "Book Sponsorship"
    CP->>SBP: navigate(/sponsorship/:id)
    SBP->>BE: GET /api/championships/:id/timeline
    BE->>DB: Championship.findOne + Ad.find
    DB-->>BE: championship + booking segments
    BE-->>SBP: { championship, segments }
    SBP->>U: Render color-coded timeline
    U->>SBP: Select start + end date
    SBP->>U: Show live preview block (blue)
    U->>SBP: Click "Confirm Booking"
    SBP->>BE: POST /api/sponsorships/check-availability
    BE->>DB: Ad.find overlapping active ads
    DB-->>BE: conflicts (if any)
    BE-->>SBP: { available: true } or { available: false, conflicts }
    alt available
        SBP->>CAP: navigate(/ads, { fromSponsorship: true, ... })
    else conflict
        SBP->>U: Show conflict error message
    end
```

---

## Components and Interfaces

### ChampionshipPage.jsx (modified)

**Change**: Update `handleSponsorshipBooking` to navigate to `/sponsorship/:id` instead of `/ads`.

```javascript
// Before
navigate('/ads', { state: { fromSponsorship: true, ... } });

// After
navigate(`/sponsorship/${champ.championship_id}`, {
  state: {
    championshipName: champ.championship_name,
    category: champ.category,
    startDate: champ.start_date,
    endDate: champ.end_date,
  },
});
```

---

### SponsorBookingPage.jsx (new)

**Route**: `/sponsorship/:championshipId`

**Props**: None (reads from `useParams` and `useLocation`)

**State shape**:

```javascript
{
  timelineData: null,   // TimelineData | null
  loading: boolean,
  error: string | null,
  startDate: string,    // ISO date string, '' if unset
  endDate: string,      // ISO date string, '' if unset
  dateErrors: {
    startDate: string | null,
    endDate: string | null,
    range: string | null,
  },
  confirming: boolean,  // true while availability API call is in flight
  conflictError: string | null,
}
```

**TypeScript-style interface**:

```typescript
interface TimelineData {
  championship_name: string;
  category: string;
  start_date: string;   // ISO date string
  end_date: string;     // ISO date string
  segments: BookingSegment[];
}

interface BookingSegment {
  startDate: string;    // ISO date string
  endDate: string;      // ISO date string
  adStatus: 'Pending' | 'Approved' | 'Active';
  ownerEmail: string;
  isExpired: boolean;   // computed by backend: endDate < now
}
```

**Responsibilities**:
- On mount: call `GET /api/championships/:id/timeline`; fall back to `location.state` for championship name/dates if API is slow
- Render `SponsorshipTimeline` with `timelineData` and `{ startDate, endDate }` for live preview
- Render `DateRangePicker` section (two `<input type="date">` fields)
- Validate dates client-side before calling the availability API
- On "Confirm Booking": call `POST /api/sponsorships/check-availability`; on success navigate to `/ads`
- On "Cancel": navigate back to `/championship`

---

### SponsorshipTimeline.jsx (new)

**Props**:

```typescript
interface SponsorshipTimelineProps {
  startDate: string;          // championship start_date
  endDate: string;            // championship end_date
  segments: BookingSegment[]; // from Timeline API
  previewStart: string | null; // user's selected start date
  previewEnd: string | null;   // user's selected end date
  loading: boolean;
}
```

**Rendering logic**:

The timeline is a single `<div>` with `position: relative`. Each block is absolutely positioned using percentage offsets calculated from the championship's total duration.

```
blockLeft%  = (blockStart - champStart) / champDuration * 100
blockWidth% = (blockEnd   - blockStart) / champDuration * 100
```

**Color coding**:

| Condition | Color | Tailwind class |
|---|---|---|
| Available range | Green | `bg-green-400` |
| Active booking (endDate ≥ now) | Red | `bg-red-400` |
| Expired booking (endDate < now) | Gray | `bg-gray-400` |
| Live preview (user selection) | Blue | `bg-blue-400 opacity-70` |
| Live preview overlapping booked | Red outline | `ring-2 ring-red-500` |

**Legend**: Rendered below the timeline bar with color swatches.

**Tooltip**: Each block shows a `title` attribute with `startDate → endDate` for native browser tooltip on hover.

**Loading state**: Renders a pulsing skeleton bar (`animate-pulse bg-gray-200`).

---

## Data Models

No new MongoDB collections are needed. The feature reuses:

### Ad (existing, no schema changes)

Relevant fields already present:
- `championshipId: Number` — links ad to a championship
- `startDate: Date`, `endDate: Date` — booking period
- `adStatus: String` — `'Pending' | 'Approved' | 'Active'` treated as active bookings; `endDate < now` = expired

### Championship (existing, no schema changes)

Relevant fields already present:
- `championship_id: Number`
- `championship_name: String`
- `category: String`
- `start_date: String`, `end_date: String`

---

## API Contracts

### GET /api/championships/:id/timeline

Returns championship details and all booking segments for the visual timeline.

**Auth**: Bearer token required (reuse existing `requireAuth` middleware)

**Path param**: `id` — numeric championship_id

**Success 200**:
```json
{
  "success": true,
  "data": {
    "championship_name": "National Chess Open 2025",
    "category": "Chess",
    "start_date": "2025-09-01",
    "end_date": "2025-09-30",
    "segments": [
      {
        "startDate": "2025-09-05",
        "endDate": "2025-09-10",
        "adStatus": "Approved",
        "ownerEmail": "sponsor@example.com",
        "isExpired": false
      },
      {
        "startDate": "2025-08-20",
        "endDate": "2025-09-03",
        "adStatus": "Active",
        "ownerEmail": "old@example.com",
        "isExpired": true
      }
    ]
  }
}
```

**Error 400**: `id` is not a valid number
```json
{ "success": false, "message": "Invalid championship ID" }
```

**Error 404**: Championship not found
```json
{ "success": false, "message": "Championship not found" }
```

---

### POST /api/sponsorships/check-availability

Validates a proposed date range against existing active bookings for a championship.

**Auth**: Bearer token required

**Request body**:
```json
{
  "championshipId": 42,
  "startDate": "2025-09-12",
  "endDate": "2025-09-18"
}
```

**Success 200 — available**:
```json
{ "available": true }
```

**Success 200 — conflict**:
```json
{
  "available": false,
  "conflicts": [
    {
      "startDate": "2025-09-10",
      "endDate": "2025-09-15",
      "adStatus": "Approved",
      "ownerEmail": "other@example.com"
    }
  ]
}
```

**Error 400**: Missing or invalid fields
```json
{ "success": false, "message": "championshipId, startDate, and endDate are required" }
```

**Error 400**: startDate not before endDate
```json
{ "success": false, "message": "startDate must be before endDate" }
```

---

## Key Algorithms

### Timeline Segment Computation (Backend)

```pascal
FUNCTION getTimelineSegments(championshipId)
  INPUT: championshipId: Number
  OUTPUT: { championship, segments[] }

  SEQUENCE
    champ ← Championship.findOne({ championship_id: championshipId })
    IF champ IS NULL THEN THROW NotFoundError END IF

    ads ← Ad.find({
      championshipId: championshipId,
      adStatus: { $in: ['Pending', 'Approved', 'Active'] }
    }).select('startDate endDate adStatus ownerEmail')

    now ← new Date()

    segments ← ads.map(ad => ({
      startDate: ad.startDate,
      endDate:   ad.endDate,
      adStatus:  ad.adStatus,
      ownerEmail: ad.ownerEmail,
      isExpired: ad.endDate < now
    }))

    RETURN { championship: champ, segments }
  END SEQUENCE
END FUNCTION
```

**Preconditions**: `championshipId` is a valid positive integer  
**Postconditions**: All returned segments have `adStatus` in `['Pending', 'Approved', 'Active']`; `isExpired` is computed server-side at request time

---

### Overlap Detection (Backend)

```pascal
FUNCTION checkAvailability(championshipId, proposedStart, proposedEnd)
  INPUT: championshipId: Number, proposedStart: Date, proposedEnd: Date
  OUTPUT: { available: boolean, conflicts: Segment[] }

  SEQUENCE
    now ← new Date()

    // Only non-expired, active-status ads count as conflicts
    conflicts ← Ad.find({
      championshipId: championshipId,
      adStatus: { $in: ['Pending', 'Approved', 'Active'] },
      endDate: { $gte: now },                  // not expired
      startDate: { $lt: proposedEnd },         // overlap rule left side
      endDate:   { $gt: proposedStart }        // overlap rule right side
    })

    IF conflicts.length > 0 THEN
      RETURN { available: false, conflicts }
    ELSE
      RETURN { available: true }
    END IF
  END SEQUENCE
END FUNCTION
```

**Overlap rule**: `existingStart < proposedEnd AND existingEnd > proposedStart`  
**Preconditions**: `proposedStart < proposedEnd`  
**Postconditions**: Expired bookings (endDate < now) are never included in conflicts

---

### Timeline Block Positioning (Frontend)

```javascript
function toPercent(date, champStart, champDuration) {
  return ((date - champStart) / champDuration) * 100;
}

function computeBlocks(segments, champStart, champEnd, now) {
  const champDuration = champEnd - champStart;
  const bookedRanges = segments
    .filter(s => !s.isExpired)
    .map(s => ({ start: new Date(s.startDate), end: new Date(s.endDate) }));

  // Build available ranges by subtracting booked ranges from [champStart, champEnd]
  const availableRanges = subtractRanges(champStart, champEnd, bookedRanges);

  const blocks = [];

  // Available blocks (green)
  for (const r of availableRanges) {
    blocks.push({
      left:   toPercent(r.start, champStart, champDuration),
      width:  toPercent(r.end, champStart, champDuration) - toPercent(r.start, champStart, champDuration),
      color:  'green',
    });
  }

  // Booked / expired blocks
  for (const s of segments) {
    const start = new Date(s.startDate);
    const end   = new Date(s.endDate);
    blocks.push({
      left:   toPercent(start, champStart, champDuration),
      width:  toPercent(end, champStart, champDuration) - toPercent(start, champStart, champDuration),
      color:  s.isExpired ? 'gray' : 'red',
      label:  `${s.startDate} → ${s.endDate}`,
    });
  }

  return blocks;
}
```

---

### Live Preview Conflict Detection (Frontend)

```javascript
function hasPreviewConflict(previewStart, previewEnd, segments) {
  const ps = new Date(previewStart);
  const pe = new Date(previewEnd);
  return segments.some(s => {
    if (s.isExpired) return false;
    const ss = new Date(s.startDate);
    const se = new Date(s.endDate);
    return ss < pe && se > ps; // standard overlap rule
  });
}
```

---

### Frontend State Machine

```
States: idle → loading → loaded → confirming → navigating
                              ↘ error

Transitions:
  idle       → loading    : component mounts
  loading    → loaded     : Timeline API returns success
  loading    → error      : Timeline API returns error
  loaded     → loaded     : user changes date inputs (live preview updates)
  loaded     → confirming : user clicks "Confirm Booking" with valid dates
  confirming → navigating : Availability API returns { available: true }
  confirming → loaded     : Availability API returns { available: false } (show conflict error)
  confirming → error      : Availability API network failure
  error      → loading    : user clicks "Retry"
  loaded     → idle       : user clicks "Cancel" → navigate back
```

---

## Error Handling

| Scenario | Detection | UI Response | Recovery |
|---|---|---|---|
| Invalid championshipId in URL | 404 from Timeline API | "Championship not found" message | Back button to /championship |
| Timeline API network failure | fetch throws | Error state with Retry button | User clicks Retry |
| Date outside championship range | Client-side validation | Inline error under date input | User corrects dates |
| endDate not after startDate | Client-side validation | Inline error under endDate input | User corrects dates |
| Overlap conflict | Availability API `available: false` | Red conflict banner listing conflicting dates | User picks different dates |
| Availability API network failure | fetch throws | Toast error, confirm button re-enabled | User retries confirm |
| Navigation to CreateAdPage fails | React Router error | Error message with manual retry | User clicks retry |

---

## Backend Implementation Plan

### New file: `backend/routes/sponsorships.js`

```javascript
const express = require('express');
const router  = express.Router();
const { requireAuth } = require('../middleware/auth'); // existing middleware
const { checkAvailability } = require('../controllers/sponsorshipController');

router.post('/check-availability', requireAuth, checkAvailability);

module.exports = router;
```

### New file: `backend/controllers/sponsorshipController.js`

Exports:
- `checkAvailability(req, res)` — implements the overlap detection algorithm above

### Modified: `backend/controllers/championshipController.js`

Add new export:
- `getChampionshipTimeline(req, res)` — implements the timeline segment computation algorithm above

### Modified: `backend/routes/championshipRoutes.js`

Add:
```javascript
router.get('/:id/timeline', requireAuth, getChampionshipTimeline);
```

### Modified: `backend/server.js`

Mount new router:
```javascript
app.use('/api/sponsorships', require('./routes/sponsorships'));
```

---

## Frontend Implementation Plan

### New file: `src/components/SponsorBookingPage.jsx`

- Uses `useParams` for `championshipId`, `useLocation` for optional nav state
- Fetches `GET /api/championships/:id/timeline` on mount
- Renders `SponsorshipTimeline` and date inputs
- Calls `POST /api/sponsorships/check-availability` on confirm
- Navigates to `/ads` with sponsorship state on success

### New file: `src/components/SponsorshipTimeline.jsx`

- Pure presentational component
- Computes block positions from props
- Renders color-coded blocks with tooltips
- Renders live preview block when both dates are provided
- Renders legend

### Modified: `src/App.jsx`

Add route:
```jsx
<Route path="/sponsorship/:championshipId" element={<SponsorBookingPage />} />
```

### Modified: `src/components/ChampionshipPage.jsx`

Update `handleSponsorshipBooking` to navigate to `/sponsorship/:id` instead of `/ads`.

---

## Performance Considerations

- The Timeline API query hits two collections (Championship + Ad). Add a compound index on `{ championshipId: 1, adStatus: 1 }` on the `ads` collection to speed up segment retrieval.
- The Availability API query uses the same index plus a date range filter — covered by the same compound index extended to `{ championshipId: 1, adStatus: 1, endDate: 1, startDate: 1 }`.
- Timeline data is fetched once on mount and cached in component state. No polling needed.
- Block position calculations are pure math (no DOM queries) and run synchronously — no memoization needed for typical championship durations.

---

## Security Considerations

- Both new endpoints require a valid JWT Bearer token via the existing `requireAuth` middleware.
- `championshipId` from the URL/body is treated as untrusted input — always validated as a number and looked up in MongoDB before use.
- `startDate` and `endDate` from the request body are parsed as `Date` objects server-side; invalid date strings are rejected with 400.
- The availability check is always performed server-side before navigation — client-side live preview conflict detection is a UX convenience only and is not trusted for booking decisions.
- `ownerEmail` is included in timeline segments only for display purposes; no sensitive data beyond email is exposed.

---

## Testing Strategy

### Unit Testing

Test pure utility functions in isolation:
- `computeBlocks(segments, champStart, champEnd, now)` — verify block positions sum to 100% width, verify color assignment per segment status
- `hasPreviewConflict(previewStart, previewEnd, segments)` — test all overlap edge cases including adjacent (touching) ranges, expired segments, and empty segment arrays
- `toPercent(date, champStart, champDuration)` — verify boundary values (0% at champStart, 100% at champEnd)
- `checkAvailability` controller — mock `Ad.find`, test expired exclusion, missing fields, invalid date order

### Property-Based Testing

Use `fast-check` (already available in the JS ecosystem) to verify:
- **Overlap symmetry**: for any two random date ranges A and B, `overlap(A, B) === overlap(B, A)`
- **Block coverage**: for any random set of non-overlapping booking segments within a championship duration, the computed available ranges plus booked ranges exactly cover [champStart, champEnd]
- **Expired exclusion**: for any ad with `endDate < now`, `checkAvailability` never returns it as a conflict regardless of the proposed range
- **Navigation state completeness**: for any valid championship and date selection, the navigation state object always contains all six required fields with non-null values

### Integration Testing

- `GET /api/championships/:id/timeline` with seeded DB: verify segment shape, `isExpired` flag, 404 on unknown id, 400 on non-numeric id
- `POST /api/sponsorships/check-availability` with seeded DB: verify available=true when no overlap, available=false with conflicts when overlap exists, expired ads excluded
- Full frontend flow (manual/E2E): ChampionshipPage → SponsorBookingPage → date selection → live preview → confirm → CreateAdPage pre-fill

---

## Correctness Properties

### Property 1: Timeline Completeness

*For any* championship with duration D, the union of all rendered Timeline_Blocks (available + booked + expired) SHALL exactly cover the full championship duration [start_date, end_date] with no gaps and no overlaps between blocks of different types.

**Validates: Requirements 4.1, 4.2, 4.3, 4.4**

---

### Property 2: Expired Booking Availability

*For any* Sponsorship_Ad whose `endDate` is before the current server time, the Availability_API SHALL NOT include that ad in the `conflicts` array for any proposed date range, regardless of overlap.

**Validates: Requirements 9.3, 10.2**

---

### Property 3: Overlap Rule Symmetry

*For any* two date ranges A = [a1, a2] and B = [b1, b2], the overlap detection function SHALL return `true` if and only if `a1 < b2 AND a2 > b1`. This property SHALL hold for all orderings of A and B.

**Validates: Requirements 3.6, 10.1**

---

### Property 4: Live Preview Visibility Invariant

*For any* state of the DateRangePicker, the Live_Preview block SHALL be visible on the SponsorshipTimeline if and only if both `startDate` and `endDate` are set and `startDate < endDate`. If either date is absent or the range is invalid, the Live_Preview block SHALL NOT be rendered.

**Validates: Requirements 5.5, 5.6, 6.1, 6.5**

---

### Property 5: Navigation State Completeness

*For any* confirmed booking that passes availability validation, the navigation state passed to CreateAdPage SHALL contain all six required fields: `fromSponsorship`, `championshipId`, `championshipName`, `category`, `startDate`, and `endDate`. No field SHALL be `undefined` or `null`.

**Validates: Requirements 8.1, 8.2**

---

### Property 6: Date Constraint Enforcement

*For any* championship with `start_date` S and `end_date` E, the DateRangePicker SHALL reject (with a validation error) any proposed `startDate` < S or any proposed `endDate` > E, and SHALL prevent the confirm action from proceeding.

**Validates: Requirements 5.2, 5.3, 7.4, 7.5**

---

### Property 7: Conflict Display Consistency

*For any* proposed date range that the Availability_API returns as `{ available: false }`, the SponsorBookingPage SHALL display a conflict error message and SHALL NOT navigate to CreateAdPage. Conversely, if the API returns `{ available: true }`, the page SHALL navigate to CreateAdPage without displaying a conflict error.

**Validates: Requirements 7.2, 7.3**

---

### Property 8: Segment Status Exclusivity

*For any* segment returned by the Timeline_API, its rendered color SHALL be exactly one of: green (available), red (active booking), or gray (expired booking). No segment SHALL be rendered with more than one status color simultaneously.

**Validates: Requirements 4.2, 4.3, 4.4, 9.4**
