# Design Document: Sponsorship Booking Flow

## Overview

This feature adds a complete end-to-end sponsorship booking flow to the MERN Education Championship Platform. When a user clicks "Book Me as Sponsor" on a championship, they are guided through slot availability checking, plan selection, ad creation with pre-filled sponsorship context, payment via Razorpay, and final booking confirmation — all while preventing overbooking and duplicate bookings.

The flow integrates with the existing Express + MongoDB backend and React + Vite + Tailwind CSS frontend, extending the current `Ad` model and `Championship` model with a new `SponsorshipBooking` collection and a set of new API endpoints.

---

## Architecture

### High-Level System Architecture

```mermaid
graph TD
    A[ChampionshipPage.jsx] -->|navigate /sponsor-booking/:champId| B[SponsorBookingPage.jsx]
    B -->|GET /api/sponsorships/:champId| C[Sponsorship API]
    B -->|navigate /ads/create + state| D[CreateAdPage.jsx]
    D -->|POST /api/payment/create-order| E[Payment API]
    D -->|POST /api/payment/verify| F[Payment Verify API]
    F -->|POST /api/sponsorships/book| G[Booking API]
    G -->|write| H[(MongoDB: sponsorship_bookings)]
    G -->|update| I[(MongoDB: championships)]
    C -->|read| H
    C -->|read| I
    J[ChampionshipAds API] -->|GET /api/championship-ads/:champId| K[Sidebar / Dashboard]
    H -->|join| J
```

### Request / Response Flow

```mermaid
sequenceDiagram
    participant U as User
    participant CP as ChampionshipPage
    participant SBP as SponsorBookingPage
    participant CAP as CreateAdPage
    participant BE as Backend API
    participant DB as MongoDB

    U->>CP: Click "Book Me as Sponsor"
    CP->>SBP: navigate(/sponsor-booking/:champId, state)
    SBP->>BE: GET /api/sponsorships/:champId
    BE->>DB: query sponsorship_bookings + championships
    DB-->>BE: slots data + pricing
    BE-->>SBP: { totalSlots, bookedSlots, availableSlots, plans, dates }
    U->>SBP: Select plan + Continue
    SBP->>CAP: navigate(/ads/create, { championshipId, selectedPlan, ... })
    U->>CAP: Fill ad details + upload banner
    CAP->>BE: POST /api/payment/create-order
    BE-->>CAP: { order }
    CAP->>U: Razorpay modal opens
    U->>CAP: Payment success callback
    CAP->>BE: POST /api/payment/verify (includes sponsorship fields)
    BE->>DB: create Ad + create SponsorshipBooking + update Championship
    DB-->>BE: saved documents
    BE-->>CAP: { success, booking, ad }
    CAP->>U: Toast + Booking Confirmation Modal
    U->>CP: Auto-refresh → "Already Booked" button
```

---

## Components and Interfaces

### Component Tree

```
App.jsx
├── /championship          → ChampionshipPage.jsx        (modified)
├── /sponsor-booking/:id   → SponsorBookingPage.jsx       (new)
└── /ads/create            → CreateAdPage.jsx             (modified)
                                └── BookingConfirmationModal.jsx  (new)
```

### Component: ChampionshipPage.jsx (modified)

**Purpose**: Lists championships fetched from the external API. The "Book Me as Sponsor" button navigates to the new route instead of rendering an inline component.

**Key change**: Replace `handleSponsorshipBooking` inline view-switch with `useNavigate`.

```typescript
interface ChampionshipRow {
  championship_id: number
  championship_name: string
  category: string
  start_date: string        // ISO date string from external API
  end_date: string
  sponsorship_status: 'Booked' | 'Not Booked'
  sponsorship_start_date?: string
  sponsorship_end_date?: string
}

// Navigation state passed to SponsorBookingPage
interface SponsorBookingNavState {
  championshipId: number
  championshipName: string
  category: string
  startDate: string
  endDate: string
}
```

**Responsibilities**:
- Fetch championships from `GET /api/championships`
- Render table with status badges
- On "Book Me as Sponsor" click: call `navigate('/sponsor-booking/:id', { state: SponsorBookingNavState })`
- After booking completes: re-fetch championships to reflect updated `sponsorship_status`

---

### Component: SponsorBookingPage.jsx (new)

**Purpose**: Displays sponsorship availability for a specific championship and lets the user select a plan before proceeding to ad creation.

```typescript
interface SponsorshipAvailability {
  championshipId: number
  championshipName: string
  category: string
  startDate: string
  endDate: string
  totalSlots: number
  bookedSlots: number
  availableSlots: number
  isExpired: boolean
  isFull: boolean
  userAlreadyBooked: boolean
  plans: SponsorshipPlan[]
}

interface SponsorshipPlan {
  id: 'DAILY' | 'WEEKLY' | 'MONTHLY'
  label: string
  unitPrice: number       // ₹ per unit
  unitLabel: string       // 'day' | 'week' | 'month'
  minDuration: number
  maxDuration: number
  description: string
}

// State shape
interface SponsorBookingPageState {
  availability: SponsorshipAvailability | null
  selectedPlan: SponsorshipPlan | null
  selectedDuration: number
  loading: boolean
  error: string | null
}
```

**Responsibilities**:
- Read `championshipId` from URL params and nav state
- Call `GET /api/sponsorships/:champId` on mount
- Render availability badges (Available / Full / Expired / Already Booked)
- Render three pricing plan cards (Daily / Weekly / Monthly)
- Compute `sponsorshipPrice = selectedPlan.unitPrice * selectedDuration`
- On "Continue to Create Ad": navigate to `/ads/create` with sponsorship state
- On "Cancel": navigate back to `/championship`

---

### Component: CreateAdPage.jsx (modified)

**Purpose**: Existing ad creation form, extended to accept pre-filled sponsorship context from React Router state.

```typescript
// Additional state when arriving from SponsorBookingPage
interface SponsorshipContext {
  championshipId: number
  championshipName: string
  selectedPlan: 'DAILY' | 'WEEKLY' | 'MONTHLY'
  selectedDuration: number
  sponsorshipPrice: number
  sponsorshipStartDate: string   // championship start_date
  sponsorshipEndDate: string     // championship end_date
}
```

**Responsibilities**:
- Detect `location.state` for sponsorship context on mount
- If context present: auto-fill championship, plan, price; disable those fields
- Allow user to fill: URL, description, banner image, duration (within plan limits)
- Validate slot availability before payment (call `GET /api/sponsorships/:champId` again)
- After successful payment + verification: show `BookingConfirmationModal`

---

### Component: BookingConfirmationModal.jsx (new)

**Purpose**: Success modal shown after a sponsorship booking is confirmed.

```typescript
interface BookingConfirmationProps {
  booking: SponsorshipBooking
  onClose: () => void
  onViewChampionships: () => void
}
```

---

## Data Models

### MongoDB: SponsorshipBooking

```javascript
// backend/models/SponsorshipBooking.js
{
  championshipId:    Number,    // required, indexed
  userId:            String,    // ownerEmail (matches Ad.ownerEmail)
  adId:              ObjectId,  // ref: 'Ad', set after ad creation
  selectedPlan:      String,    // enum: ['DAILY', 'WEEKLY', 'MONTHLY']
  duration:          Number,    // units in selectedPlan
  totalPrice:        Number,    // ₹
  bookingDate:       Date,      // default: Date.now
  sponsorshipStatus: String,    // enum: ['ACTIVE', 'CANCELLED', 'EXPIRED']
  sponsorshipStart:  Date,      // championship start_date
  sponsorshipEnd:    Date,      // championship end_date
  payment: {
    paymentId:       String,
    orderId:         String,
    amount:          Number,
    paymentStatus:   String,    // enum: ['SUCCESS', 'FAILED']
    paymentSignature:String
  }
}
// collection: 'sponsorship_bookings'
// Indexes: championshipId, userId, sponsorshipStatus
```

### MongoDB: Championship (extended)

The existing `Championship` model gains two optional fields:

```javascript
// Added to ChampionshipSchema
sponsorship_start_date: { type: String, default: null }
sponsorship_end_date:   { type: String, default: null }
// sponsorship_status already exists: 'Booked' | 'Not Booked'
```

### MongoDB: Ad (extended)

The existing `Ad` model gains one optional field to link to a sponsorship booking:

```javascript
// Added to AdSchema
championshipId: { type: Number, default: null, index: true }
```

---

## API Contracts

### GET /api/sponsorships/:champId

Returns slot availability and pricing plans for a championship.

**Auth**: Bearer token required

**Response 200**:
```json
{
  "success": true,
  "data": {
    "championshipId": 42,
    "championshipName": "National Chess Open 2025",
    "category": "Chess",
    "startDate": "2025-09-01",
    "endDate": "2025-09-30",
    "totalSlots": 5,
    "bookedSlots": 2,
    "availableSlots": 3,
    "isExpired": false,
    "isFull": false,
    "userAlreadyBooked": false,
    "plans": [
      { "id": "DAILY",   "label": "Daily",   "unitPrice": 100,  "unitLabel": "day",   "minDuration": 1, "maxDuration": 30 },
      { "id": "WEEKLY",  "label": "Weekly",  "unitPrice": 500,  "unitLabel": "week",  "minDuration": 1, "maxDuration": 12 },
      { "id": "MONTHLY", "label": "Monthly", "unitPrice": 1500, "unitLabel": "month", "minDuration": 1, "maxDuration": 3  }
    ]
  }
}
```

**Response 404**: Championship not found  
**Response 409**: `{ "success": false, "message": "Already booked", "code": "ALREADY_BOOKED" }`  
**Response 410**: `{ "success": false, "message": "Sponsorship period has expired", "code": "EXPIRED" }`  
**Response 423**: `{ "success": false, "message": "All slots are full", "code": "SLOTS_FULL" }`

---

### POST /api/sponsorships/book

Creates a sponsorship booking after payment verification. Called internally from the payment verify route.

**Body**:
```json
{
  "championshipId": 42,
  "adId": "64abc...",
  "selectedPlan": "WEEKLY",
  "duration": 2,
  "totalPrice": 1000,
  "payment": {
    "paymentId": "pay_xxx",
    "orderId": "order_xxx",
    "amount": 100000,
    "paymentStatus": "SUCCESS",
    "paymentSignature": "sig_xxx"
  }
}
```

**Response 201**:
```json
{
  "success": true,
  "booking": { "_id": "...", "championshipId": 42, "sponsorshipStatus": "ACTIVE", ... }
}
```

**Response 409**: Duplicate booking or slots full  
**Response 410**: Sponsorship expired

---

### GET /api/championship-ads/:champId

Returns active ads linked to a championship for sidebar/dashboard display.

**Auth**: None required (public)

**Response 200**:
```json
{
  "success": true,
  "ads": [
    {
      "_id": "...",
      "url": "https://sponsor.com",
      "description": "...",
      "creativeImageDataUrl": "data:image/...",
      "impressions": 120,
      "clicks": 8
    }
  ]
}
```

---

## Key Algorithms

### Slot Availability Calculation

```pascal
FUNCTION getSponsorshipAvailability(champId, userEmail)
  INPUT: champId: Number, userEmail: String
  OUTPUT: SponsorshipAvailability

  SEQUENCE
    champ ← Championship.findOne({ championship_id: champId })
    IF champ IS NULL THEN
      THROW NotFoundError("Championship not found")
    END IF

    now ← Date.now()
    champEndDate ← parseDate(champ.end_date)

    IF champEndDate < now THEN
      RETURN { isExpired: true, availableSlots: 0, ... }
    END IF

    totalSlots ← SPONSORSHIP_TOTAL_SLOTS  // configurable, default 5
    bookings ← SponsorshipBooking.find({
      championshipId: champId,
      sponsorshipStatus: 'ACTIVE'
    })
    bookedSlots ← bookings.length
    availableSlots ← totalSlots - bookedSlots

    userAlreadyBooked ← bookings.some(b => b.userId === userEmail)

    RETURN {
      totalSlots,
      bookedSlots,
      availableSlots,
      isExpired: false,
      isFull: availableSlots <= 0,
      userAlreadyBooked,
      plans: SPONSORSHIP_PLANS
    }
  END SEQUENCE
END FUNCTION
```

**Preconditions**:
- `champId` is a valid positive integer
- `userEmail` is a non-empty authenticated email

**Postconditions**:
- `availableSlots = totalSlots - bookedSlots`
- `isFull = availableSlots <= 0`
- `isExpired = champEndDate < now`

---

### Booking Creation with Duplicate Prevention

```pascal
FUNCTION createSponsorshipBooking(champId, userEmail, adId, plan, duration, price, payment)
  INPUT: booking parameters
  OUTPUT: SponsorshipBooking document

  SEQUENCE
    // Re-validate availability atomically
    availability ← getSponsorshipAvailability(champId, userEmail)

    IF availability.isExpired THEN
      THROW GoneError("Sponsorship period has expired")
    END IF

    IF availability.isFull THEN
      THROW ConflictError("All sponsorship slots are full")
    END IF

    IF availability.userAlreadyBooked THEN
      THROW ConflictError("You have already booked a sponsorship for this championship")
    END IF

    // Create booking document
    booking ← SponsorshipBooking.create({
      championshipId: champId,
      userId: userEmail,
      adId: adId,
      selectedPlan: plan,
      duration: duration,
      totalPrice: price,
      bookingDate: now,
      sponsorshipStatus: 'ACTIVE',
      payment: payment
    })

    // Update championship sponsorship_status if all slots now full
    newBookedCount ← availability.bookedSlots + 1
    IF newBookedCount >= availability.totalSlots THEN
      Championship.updateOne(
        { championship_id: champId },
        { $set: { sponsorship_status: 'Booked' } }
      )
    END IF

    // Link ad to championship
    Ad.updateOne({ _id: adId }, { $set: { championshipId: champId } })

    RETURN booking
  END SEQUENCE
END FUNCTION
```

**Preconditions**:
- Payment has been verified by Razorpay signature check
- `adId` references a valid, just-created Ad document

**Postconditions**:
- Exactly one `SponsorshipBooking` document is created
- `Championship.sponsorship_status` is updated to `'Booked'` when all slots are filled
- `Ad.championshipId` is set to `champId`

---

### Price Computation

```pascal
FUNCTION computeSponsorshipPrice(plan, duration)
  INPUT: plan: 'DAILY' | 'WEEKLY' | 'MONTHLY', duration: Number
  OUTPUT: totalPrice: Number

  SEQUENCE
    PRICING ← {
      DAILY:   { unitPrice: 100,  min: 1, max: 30 },
      WEEKLY:  { unitPrice: 500,  min: 1, max: 12 },
      MONTHLY: { unitPrice: 1500, min: 1, max: 3  }
    }

    config ← PRICING[plan]

    IF config IS NULL THEN
      THROW ValidationError("Invalid plan")
    END IF

    IF duration < config.min OR duration > config.max THEN
      THROW ValidationError("Duration out of range for plan")
    END IF

    RETURN config.unitPrice * duration
  END SEQUENCE
END FUNCTION
```

---

### Frontend: Plan Selection State Machine

```pascal
STATES: idle → loading → loaded → plan_selected → navigating

TRANSITIONS:
  idle       → loading       : component mounts, fetch starts
  loading    → loaded        : API returns availability data
  loading    → error         : API returns error
  loaded     → plan_selected : user clicks a plan card
  plan_selected → loaded     : user clicks a different plan card
  plan_selected → navigating : user clicks "Continue to Create Ad"
  navigating → (CreateAdPage): React Router navigation completes
  loaded     → idle          : user clicks "Cancel"
```

---

## Error Handling

### Error Scenario 1: Slots Full

**Condition**: `GET /api/sponsorships/:champId` returns `isFull: true`  
**Response**: Disable all plan cards, show red badge "All Slots Full", hide "Continue" button  
**Recovery**: User can only cancel

### Error Scenario 2: Sponsorship Expired

**Condition**: Championship `end_date` is in the past  
**Response**: Show amber badge "Sponsorship Closed", disable booking  
**Recovery**: User can only cancel

### Error Scenario 3: Already Booked

**Condition**: `userAlreadyBooked: true` from API  
**Response**: Show blue badge "Already Booked by You", disable booking  
**Recovery**: User can navigate to their existing ad

### Error Scenario 4: Race Condition (Slot Taken Between Selection and Payment)

**Condition**: Slot was available at plan selection but taken by the time `POST /api/sponsorships/book` runs  
**Response**: Backend returns 409; frontend shows toast "Slot just filled — please refresh"  
**Recovery**: User is redirected back to `SponsorBookingPage` with refreshed data

### Error Scenario 5: Payment Failure

**Condition**: Razorpay `handler` is not called (user dismisses modal or payment fails)  
**Response**: No booking is created; show toast "Payment cancelled"  
**Recovery**: User can retry from `CreateAdPage`

### Error Scenario 6: Network / API Error

**Condition**: `GET /api/sponsorships/:champId` fails with network error  
**Response**: Show error state with "Retry" button  
**Recovery**: User clicks Retry to re-fetch

---

## Testing Strategy

### Unit Testing Approach

Test pure utility functions in isolation:
- `computeSponsorshipPrice(plan, duration)` — valid inputs, boundary values, invalid plan
- `getSponsorshipAvailability()` — mock DB, test expired/full/available/already-booked branches
- `createSponsorshipBooking()` — mock DB, test duplicate prevention, slot-full guard, championship status update

### Property-Based Testing Approach

**Property Test Library**: fast-check (already in the JS ecosystem)

Key properties to verify:
- `computeSponsorshipPrice` is always `unitPrice * duration` for any valid `(plan, duration)` pair
- `availableSlots` is always `totalSlots - bookedSlots` and never negative
- A booking created for user A never affects `userAlreadyBooked` for user B
- After `n` bookings where `n = totalSlots`, `isFull` is always `true`

### Integration Testing Approach

- `GET /api/sponsorships/:champId` with seeded DB: verify slot counts, plan shapes, expiry logic
- `POST /api/sponsorships/book` with duplicate attempt: verify 409 on second call
- Full flow: create order → verify payment → assert booking + ad + championship all updated atomically

---

## Performance Considerations

- Sponsorship availability queries are lightweight (count of active bookings per championship). Add a compound index on `{ championshipId: 1, sponsorshipStatus: 1 }` in `sponsorship_bookings`.
- Championship ads sidebar query uses `{ championshipId: 1, adStatus: 1 }` index on the `ads` collection.
- `creativeImageDataUrl` (base64) is already stored in MongoDB per the existing `Ad` model — no change needed.
- The external championship API is called on every page load; consider a short TTL cache (30s) in `championshipService.js` to reduce upstream load.

---

## Security Considerations

- All booking and payment endpoints require a valid JWT Bearer token (`requireAuth` middleware already in `ads.js`).
- Slot availability is re-validated server-side inside `createSponsorshipBooking` even if the client claims slots are available — prevents client-side bypass.
- Razorpay signature verification (HMAC-SHA256) is already implemented in the payment verify route; sponsorship booking creation is gated behind it.
- `championshipId` from the client is treated as untrusted input — always looked up in MongoDB before use.
- Duplicate booking prevention uses a DB-level check (not just client state) to handle race conditions.

---

## Dependencies

**Backend (new)**:
- No new npm packages required — uses existing `mongoose`, `express`, `jsonwebtoken`

**Frontend (new)**:
- No new npm packages required — uses existing `react-router-dom`, `tailwindcss`
- `react-hot-toast` or similar for toast notifications (check if already installed; if not, use a simple inline toast component)

**External**:
- Razorpay checkout.js (already loaded dynamically in `CreateAdPage.jsx`)
- kGamify external API (`https://kgamify.in/championshipmaker/apis/get_category.php`) — read-only, no change

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Button Visibility Matches Sponsorship Status

*For any* list of championships, the "Book Me as Sponsor" button SHALL be rendered if and only if the championship's `sponsorship_status` is not `'Booked'`; for every championship where `sponsorship_status` is `'Booked'`, the "Already Booked" label SHALL be rendered instead.

**Validates: Requirements 1.2, 1.3**

---

### Property 2: Available Slots Invariant

*For any* championship with `totalSlots` and any number of active `SponsorshipBooking` documents `bookedSlots`, the `availableSlots` value returned by `GET /api/sponsorships/:champId` SHALL always equal `totalSlots - bookedSlots` and SHALL never be negative.

**Validates: Requirements 2.2, 2.5**

---

### Property 3: Price Computation Correctness

*For any* valid plan identifier (`'DAILY'`, `'WEEKLY'`, or `'MONTHLY'`) and any duration within that plan's allowed range, `computeSponsorshipPrice(plan, duration)` SHALL return exactly `unitPrice × duration`, where `unitPrice` is the plan's configured rate.

**Validates: Requirements 3.3, 10.7**

---

### Property 4: Sponsorship Context Completeness

*For any* valid plan selection and duration on `SponsorBookingPage`, the `Sponsorship_Context` object passed to `CreateAdPage` via router state SHALL contain all seven required fields: `championshipId`, `championshipName`, `selectedPlan`, `selectedDuration`, `sponsorshipPrice`, `sponsorshipStartDate`, and `sponsorshipEndDate`.

**Validates: Requirements 4.1**

---

### Property 5: Duplicate Booking Prevention

*For any* user who already has an active `SponsorshipBooking` for a given championship, a subsequent call to `POST /api/sponsorships/book` with the same `userId` and `championshipId` SHALL always be rejected with HTTP 409 and `code: 'ALREADY_BOOKED'`, regardless of client-reported availability state.

**Validates: Requirements 6.1, 10.4**

---

### Property 6: Slot Capacity Enforcement

*For any* championship where the count of active `SponsorshipBooking` documents equals `totalSlots`, a call to `POST /api/sponsorships/book` SHALL always be rejected with HTTP 409 and `code: 'SLOTS_FULL'`.

**Validates: Requirements 6.2**

---

### Property 7: Expired Championship Rejection

*For any* championship whose `end_date` is earlier than the current server time, a call to `POST /api/sponsorships/book` SHALL always be rejected with HTTP 410 and `code: 'EXPIRED'`.

**Validates: Requirements 6.3, 2.3**

---

### Property 8: Ad-Championship Linkage After Booking

*For any* successfully created `SponsorshipBooking`, the linked `Ad` document SHALL have its `championshipId` field set to the booked championship's `championship_id`, establishing a traceable link between the ad and the sponsorship.

**Validates: Requirements 7.3**

---

### Property 9: Championship Status Reaches 'Booked' When Full

*For any* championship, after the number of active `SponsorshipBooking` documents for that championship reaches `totalSlots`, the `Championship.sponsorship_status` field SHALL be `'Booked'`.

**Validates: Requirements 7.4**

---

### Property 10: Championship Ads Filter Correctness

*For any* `champId`, `GET /api/championship-ads/:champId` SHALL return only `Ad` documents where both `championshipId` equals `champId` AND `adStatus` equals `'ACTIVE'`; no inactive ad and no ad belonging to a different championship SHALL appear in the response.

**Validates: Requirements 9.1, 9.2**

---

### Property 11: No Booking Created on Payment Failure

*For any* payment attempt where Razorpay signature verification fails or the user dismisses the Razorpay modal, no `SponsorshipBooking` document SHALL be created in the `sponsorship_bookings` collection.

**Validates: Requirements 7.5, 10.3, 10.8**
