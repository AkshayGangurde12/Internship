# Design Document

## Sponsorship Ad Creation & Booking Flow

---

## Overview

This document describes the technical design for the end-to-end sponsorship ad booking flow. A sponsor clicks "Book Me as Sponsor" on a championship row, fills in an ad creation form, completes a demo payment, and the advertisement is automatically saved and linked to the selected championship. The ad then appears on both the Championship Dashboard and the Sponsor Dashboard with a lifecycle status that admins can update in real time.

The design extends the existing React + Vite frontend and Node.js / Express + MongoDB backend without modifying any external APIs.

---

## Architecture Overview

```
┌─────────────────────────────────────────────────────────────────┐
│  Frontend (React + Vite)                                        │
│                                                                 │
│  ChampionshipPage.jsx  ──navigate('/ads', state)──►  CreateAdPage.jsx  │
│                                                         │       │
│                                                    DemoPaymentModal    │
│                                                         │       │
│                                                    SuccessModal │
│                                                         │       │
│  DashboardMain.jsx  ◄──navigate('/dashboard')───────────┘       │
│  (Sponsor ads list with status badges)                          │
└─────────────────────────────────────────────────────────────────┘
         │                          │                    │
         ▼                          ▼                    ▼
  GET /api/championships   POST /api/payment/verify   GET /api/ads
                           (extended with ad fields   GET /api/ads/stats
                            + championshipId)         PATCH /api/ads/:id/status
                                                      GET /api/championship-ads/:champId
```

---

## Data Models

### Ad Model Extension (`backend/models/Ad.js`)

The existing `Ad` schema is extended with sponsorship-specific fields:

```js
// New fields to add to AdSchema
title:          { type: String, required: true },
brandName:      { type: String, required: true },
championshipId: { type: Number, default: null, index: true },
adStatus: {
  type: String,
  enum: ['ACTIVE', 'INACTIVE', 'Pending', 'Approved', 'Rejected', 'Active', 'Completed'],
  default: 'Pending',
  index: true,
},
```

**Migration note:** Existing ads with `adStatus: 'ACTIVE'` or `'INACTIVE'` are unaffected. New sponsorship ads created via the payment flow will use the new lifecycle values (`Pending`, `Approved`, etc.).

### Championship Model (`backend/models/Championship.js`)

No changes required. The `championship_id` (Number) field is used as the foreign key in `Ad.championshipId`.

---

## API Design

### Existing Endpoints (Extended)

#### `POST /api/payment/verify` — Extended

Accepts additional fields in the request body to support sponsorship ad creation:

**Request body (new fields):**
```json
{
  "demo_order_id": "demo_order_123",
  "demo_payment_id": "demo_pay_456",
  "championshipId": 5,
  "title": "Summer Blast Campaign",
  "brandName": "Acme Corp",
  "url": "https://acme.com",
  "description": "Optional description",
  "subscriptionType": "WEEKLY",
  "durationValue": 2,
  "startDate": "2026-06-01",
  "creativeImageDataUrl": "data:image/png;base64,..."
}
```

**Behavior change:**
- If `championshipId` is present, the created `Ad` document will have `championshipId` set and `adStatus` set to `'Pending'` (instead of `'ACTIVE'`).
- `title` and `brandName` are stored on the Ad document.
- Server computes `endDate` and `totalPrice` — client values are ignored.
- Returns HTTP 201 on success (changed from 200).

**Validation additions:**
- `title` — required string
- `brandName` — required string
- `championshipId` — optional Number; if present, must be a valid number

#### `GET /api/ads` — Unchanged

Returns all ads for the authenticated user, ordered by `createdAt` descending. The response now includes `title`, `brandName`, `championshipId`, and the new `adStatus` values.

#### `GET /api/ads/stats` — Extended

The `adStats` array in the response now includes `title`, `brandName`, `championshipId`, and `adStatus` for each ad so the Sponsor Dashboard can display them.

---

### New Endpoints

#### `PATCH /api/ads/:adId/status` — Admin status update

**Auth:** Bearer token required (any authenticated user for now; can be restricted to admin role later).

**Request body:**
```json
{ "adStatus": "Approved" }
```

**Valid values:** `Pending`, `Approved`, `Rejected`, `Active`, `Completed`

**Responses:**
- `200` — `{ success: true, ad: <updated Ad document> }`
- `400` — Invalid `adStatus` value
- `401` — Missing or invalid token
- `404` — Ad not found

**Implementation:** Added to `backend/routes/ads.js`.

---

#### `GET /api/championship-ads/:champId` — Public ads for a championship

**Auth:** None required (public endpoint).

**Response:**
```json
{
  "success": true,
  "ads": [
    {
      "_id": "...",
      "title": "Summer Blast",
      "brandName": "Acme Corp",
      "campaignUrl": "https://acme.com",
      "description": "...",
      "creativeImageDataUrl": "data:image/png;base64,...",
      "adStatus": "Active",
      "impressions": 1200,
      "clicks": 45
    }
  ]
}
```

**Filtering:** Returns ads where `championshipId === champId` and `adStatus !== 'Rejected'`.

**Implementation:** Added to `backend/routes/ads.js` and registered in `backend/server.js`.

---

## Frontend Component Design

### `ChampionshipPage.jsx` — No changes needed

The existing `handleSponsorshipBooking` function already navigates to `/ads` with the championship context via `location.state`. No changes required.

---

### `CreateAdPage.jsx` — Extended

The existing component is extended to:

1. **Accept new form fields** — `title` (required) and `brandName` (required) inputs added above the URL field.

2. **Inline validation** — Replace `alert()` calls with inline error state. A `errors` state object tracks per-field validation messages displayed in red below each input.

3. **Pass new fields to payment verify** — The `handlePaymentSuccess` function sends `title`, `brandName`, and `championshipId` (from `location.state`) to `POST /api/payment/verify`.

4. **Updated SuccessModal** — Shows ad title, championship name, subscription plan, total price, and "Pending Review" status note. On close, navigates to `/dashboard` instead of reloading.

5. **File size validation** — `handleImageUpload` checks `file.size > 10 * 1024 * 1024` and sets an error message if exceeded.

6. **Video support** — File input `accept` attribute changed to `"image/*,video/mp4,video/webm"`.

**State additions:**
```js
const [title, setTitle]         = useState('');
const [brandName, setBrandName] = useState('');
const [errors, setErrors]       = useState({});
```

**Validation logic (replaces alert calls):**
```js
const validate = () => {
  const e = {};
  if (!title.trim())     e.title     = 'Ad title is required';
  if (!brandName.trim()) e.brandName = 'Brand name is required';
  if (!url.trim())       e.url       = 'Campaign URL is required';
  if (!startDate)        e.startDate = 'Start date is required';
  // duration range check...
  setErrors(e);
  return Object.keys(e).length === 0;
};
```

---

### `DashboardMain.jsx` — Extended (Sponsor Dashboard)

1. **Ads list table** — Extended to show `title`, `brandName`, `championshipId` columns alongside existing columns.

2. **Color-coded status badges** — The `statusBadge` function is updated to handle all five lifecycle values:

| Status    | Color  | Tailwind class                        |
|-----------|--------|---------------------------------------|
| Pending   | Amber  | `bg-amber-100 text-amber-700`         |
| Approved  | Blue   | `bg-blue-100 text-blue-700`           |
| Rejected  | Red    | `bg-red-100 text-red-700`             |
| Active    | Green  | `bg-green-100 text-green-700`         |
| Completed | Gray   | `bg-gray-100 text-gray-600`           |
| ACTIVE    | Green  | (existing, kept for backward compat)  |
| INACTIVE  | Gray   | (existing, kept for backward compat)  |

3. **Impressions/clicks** — Already shown in the table; no change needed.

4. **Admin status controls** — A dropdown `<select>` is rendered in the Status column for each ad, allowing admins to change the status inline. On change, it calls `PATCH /api/ads/:adId/status` and updates the local state immediately.

   > For the initial implementation, the admin controls are visible to all authenticated users. A role-based check can be added later by checking a `role` field on the JWT payload.

5. **Data refresh** — The dashboard fetches from `GET /api/ads/stats` on mount (existing behavior). After a status update via PATCH, the local `adStats` array is updated in place without a full re-fetch.

---

## Data Flow

### Sponsorship Booking Flow (Happy Path)

```
1. Sponsor opens ChampionshipPage
   └─ GET /api/championships → renders table with "Book Me as Sponsor" buttons

2. Sponsor clicks "Book Me as Sponsor" on a row
   └─ navigate('/ads', { state: { fromSponsorship: true, championshipId, championshipName, ... } })

3. CreateAdPage renders with championship context banner (read-only)
   └─ Sponsor fills: title, brandName, URL, description, plan, duration, startDate, uploads image

4. Sponsor clicks "Pay & Submit Ad"
   └─ Client-side validation runs (title, brandName, URL, startDate, duration)
   └─ If valid → DemoPaymentModal opens with computed totalPrice

5. Sponsor completes demo payment (card form → processing → success)
   └─ POST /api/payment/create-order → { success: true, order: { id: "demo_order_..." } }
   └─ POST /api/payment/verify → creates Ad with adStatus: 'Pending', championshipId set
   └─ Returns { success: true, ad }

6. SuccessModal renders with ad details + "Pending Review" note
   └─ Sponsor clicks "Done" → navigate('/dashboard')

7. DashboardMain fetches GET /api/ads/stats
   └─ New ad appears in table with amber "Pending" badge
```

### Admin Status Update Flow

```
1. Admin opens DashboardMain (or a dedicated admin view)
   └─ GET /api/ads/stats → all ads visible

2. Admin selects new status from dropdown in the Status column
   └─ PATCH /api/ads/:adId/status { adStatus: 'Approved' }
   └─ Response: { success: true, ad: <updated> }
   └─ Local adStats state updated → badge re-renders immediately
```

---

## File Change Summary

| File | Change Type | Description |
|------|-------------|-------------|
| `backend/models/Ad.js` | Modify | Add `title`, `brandName`, `championshipId` fields; extend `adStatus` enum |
| `backend/routes/payment.js` | Modify | Accept `title`, `brandName`, `championshipId`; set `adStatus: 'Pending'`; return HTTP 201 |
| `backend/routes/ads.js` | Modify | Add `PATCH /:adId/status` and `GET /championship-ads/:champId` endpoints; extend stats response |
| `backend/server.js` | Modify | Register `GET /api/championship-ads/:champId` route (or keep in ads.js under `/api/ads`) |
| `src/components/CreateAdPage.jsx` | Modify | Add `title`, `brandName` fields; inline validation; pass new fields to verify; update SuccessModal |
| `src/components/DashboardMain.jsx` | Modify | Extended status badges; add title/brandName/championship columns; admin status dropdown |

---

## Correctness Properties

The following properties must hold at all times and will be validated via property-based tests:

**P1 — Ad only created after payment:** An `Advertisement` document with `adStatus: 'Pending'` must only exist in the database if a corresponding `payment` sub-document with `paymentStatus: 'SUCCESS'` is present on the same document.

**P2 — Championship link integrity:** If `Ad.championshipId` is set, the value must correspond to a `championship_id` that exists in the `championships` collection.

**P3 — Status enum enforcement:** `Ad.adStatus` must always be one of `['ACTIVE', 'INACTIVE', 'Pending', 'Approved', 'Rejected', 'Active', 'Completed']`. No other value can be persisted.

**P4 — Server-side price computation:** `Ad.totalPrice` must equal `PRICING[subscriptionType].unitPrice * durationValue` as computed server-side. Client-supplied price values must never be stored directly.

**P5 — Required fields present:** Every `Advertisement` created via the sponsorship flow must have non-empty `title`, `brandName`, `url`, `ownerEmail`, `startDate`, `endDate`, and `payment.paymentId`.

**P6 — Status transition guard:** An ad with `adStatus: 'Rejected'` must not be updatable to any other status via `PATCH /api/ads/:adId/status`.
