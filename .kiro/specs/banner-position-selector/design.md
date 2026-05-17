# Design Document — Banner Position Selector

## Overview

This feature extends the Create New Ad page (`CreateAdPage.jsx`) with a structured banner position selection workflow. The existing four-slot model (`header`, `sidebar`, `content`, `footer`) is replaced by eight named zones that map directly to regions in the championship page layout. The change touches three layers:

1. **Frontend** — a new `BannerPositionSelector` dropdown (inline in `CreateAdPage`), a new `InlineSlotPreview` component, and a new `BannerPositionModal` component.
2. **Backend models** — `Ad.bannerPosition` field added; `AdSlot.slotId` enum extended from 4 to 12 values.
3. **Backend routes** — `POST /api/payment/verify` accepts and validates `bannerPosition`; `GET /api/ads/slots/:champId` returns all 8 positions.

The design preserves full backward compatibility: existing `Ad` documents with no `bannerPosition` default to `null`, and the legacy `slotId` field is untouched.

---

## Architecture

```mermaid
graph TD
    subgraph Frontend
        CAP[CreateAdPage.jsx]
        BPS[BannerPositionSelector\n(inline in CreateAdPage)]
        ISP[InlineSlotPreview\nsrc/components/BannerPositionPreview.jsx]
        BPM[BannerPositionModal\nsrc/components/BannerPositionModal.jsx]
        APM[AdPreviewModal.jsx\n(unchanged)]
        SM[SlotMockup.jsx\n(unchanged)]
    end

    subgraph Backend Routes
        PAY[POST /api/payment/verify\nbackend/routes/payment.js]
        SLOTS[GET /api/ads/slots/:champId\nbackend/routes/ads.js]
    end

    subgraph Backend Models
        AD[Ad model\nbackend/models/Ad.js]
        ADSLOT[AdSlot model\nbackend/models/AdSlot.js]
    end

    CAP --> BPS
    CAP --> ISP
    CAP --> BPM
    BPM --> SM
    CAP --> APM
    CAP -->|bannerPosition in body| PAY
    CAP -->|fetch on champId present| SLOTS
    ISP -->|reads slot availability| SLOTS
    PAY --> AD
    SLOTS --> ADSLOT
```

**Data flow for position selection:**

1. User picks a position in `BannerPositionSelector` → `bannerPosition` state updates in `CreateAdPage`.
2. `InlineSlotPreview` re-renders immediately, highlighting the selected zone.
3. If a `championshipId` is present, `InlineSlotPreview` fetches `GET /api/ads/slots/:champId` to colour-code availability.
4. "Preview Position" button opens `BannerPositionModal`, which shows the full 8-zone grid with the creative in the selected zone.
5. On payment success, `handlePaymentSuccess` sends `bannerPosition` to `POST /api/payment/verify`, which persists it on the `Ad` document.

---

## Components and Interfaces

### BannerPositionSelector (inline in `CreateAdPage.jsx`)

A controlled `<select>` element rendered as part of the `CreateAdPage` form. It is not extracted to a separate file because it has no reuse outside this page.

**Props (via closure over `CreateAdPage` state):**
- `bannerPosition: string | null` — current value
- `setBannerPosition: (v: string | null) => void` — state setter
- `error: string | undefined` — inline validation message

**Behaviour:**
- First option is a disabled placeholder: `"Select a position"` with value `""`.
- Eight `<option>` elements map display labels to canonical values (see Data Models).
- On change, calls `setBannerPosition(e.target.value || null)`.
- Styled with the same Tailwind classes as the existing `subscriptionType` `<select>`.

---

### InlineSlotPreview (`src/components/BannerPositionPreview.jsx`)

Renders a schematic championship page layout using CSS Grid. All 8 zones are always visible; the selected zone is highlighted.

**Props:**
```ts
{
  selectedPosition: string | null,   // canonical BannerPosition value or null
  previewImage: string | null,       // base64 data URL of uploaded creative
  slots: SlotAvailability[],         // 8-element array from /api/ads/slots/:champId
  loading: boolean,                  // true while fetching slot availability
  fallback: boolean,                 // true when fetch failed — show warning banner
}
```

**SlotAvailability shape** (same as existing 4-slot shape, extended to 8):
```ts
{
  slotId: string,       // canonical BannerPosition value
  label: string,        // display label
  isBooked: boolean,
  isAvailable: boolean,
  bookedBy: string | null,
}
```

**Grid layout (CSS Grid):**
```
header-banner   (grid-column: 1 / -1)
header-left     header-right
content-left    content-right
sidebar-left    sidebar-right
footer-banner   (grid-column: 1 / -1)
```

**Zone colour states:**
| State | Border | Background tint | Badge |
|---|---|---|---|
| Selected | `border-orange-500` | `bg-orange-50` | "Your Ad" (orange) |
| Available | `border-green-400` | `bg-green-50` | "Available" (green) |
| Booked | `border-red-400` | `bg-red-50` | "Booked" (red) |
| Neutral (no selection) | `border-gray-200` | `bg-gray-50` | none |

**Transition:** `transition-all duration-150` on each zone div — satisfies the ≤150 ms requirement.

**Responsive:** On `< 768 px` (`sm:` breakpoint), the two-column grid collapses to a single column via `grid-cols-1 sm:grid-cols-2`.

**Fallback notice:** When `fallback === true`, renders an amber warning banner above the grid: "Slot availability could not be loaded. All positions shown as available."

---

### BannerPositionModal (`src/components/BannerPositionModal.jsx`)

A full-screen modal that reuses the visual structure of `AdPreviewModal`. It shows the 8-zone grid with the selected zone highlighted and the uploaded creative rendered inside it.

**Props:**
```ts
{
  isOpen: boolean,
  onClose: () => void,
  selectedPosition: string | null,
  previewImage: string | null,
  title: string,
  brandName: string,
  slots: SlotAvailability[],
}
```

**Structure:**
- Backdrop: `fixed inset-0 z-50 bg-black/60 backdrop-blur-sm` — closes on backdrop click.
- Panel: `bg-white rounded-2xl shadow-2xl max-w-5xl` with `scale-100 opacity-100` transition (matches `AdPreviewModal`).
- Header: orange gradient bar with title "Position Preview" and a close button.
- Body: the same `InlineSlotPreview` grid, but rendered at full modal width.
- Footer: "Close Preview" button.
- Accessibility: `role="dialog"`, `aria-modal="true"`, `aria-label="Banner Position Preview"`.
- Focus management: `CreateAdPage` holds a `useRef` on the "Preview Position" button and calls `.focus()` in the `onClose` handler.

---

### Changes to `CreateAdPage.jsx`

New state:
```js
const [bannerPosition, setBannerPosition] = useState(null);
const [positionSlots, setPositionSlots]   = useState(DEFAULT_POSITION_SLOTS);
const [positionFallback, setPositionFallback] = useState(false);
const [positionLoading, setPositionLoading]   = useState(false);
const [positionModalOpen, setPositionModalOpen] = useState(false);
const previewPositionBtnRef = useRef(null);
```

New validation rule in `validate()`:
```js
if (!bannerPosition) e.bannerPosition = 'Please select a banner position';
```

`handleBannerPositionChange(value)`:
- Sets `bannerPosition`.
- If `sponsorship?.championshipId` is present, fetches `GET /api/ads/slots/:champId` and updates `positionSlots` / `positionFallback`.

`handlePreviewPositionClick()`:
- If `!bannerPosition`, sets inline warning and returns.
- Otherwise opens `BannerPositionModal`.

`handlePaymentSuccess()` — adds `bannerPosition` to the verify request body.

`SuccessModal` — receives `bannerPosition` label and shows it in the summary row.

---

### Changes to `AdPreviewModal.jsx`

No changes required. The existing modal continues to show the 4-slot `SlotMockup` grid for the legacy "Preview Ad" flow. The new "Preview Position" flow uses `BannerPositionModal` exclusively.

---

## Data Models

### Canonical BannerPosition values

```js
const BANNER_POSITIONS = [
  'header-banner',
  'header-left',
  'header-right',
  'content-left',
  'content-right',
  'sidebar-left',
  'sidebar-right',
  'footer-banner',
];

const BANNER_POSITION_LABELS = {
  'header-banner':  'Header Banner',
  'header-left':    'Header Left',
  'header-right':   'Header Right',
  'content-left':   'Content Left',
  'content-right':  'Content Right',
  'sidebar-left':   'Sidebar Left',
  'sidebar-right':  'Sidebar Right',
  'footer-banner':  'Footer Banner',
};
```

### Ad model (`backend/models/Ad.js`) — new field

```js
bannerPosition: {
  type: String,
  enum: [
    'header-banner', 'header-left', 'header-right',
    'content-left', 'content-right',
    'sidebar-left', 'sidebar-right',
    'footer-banner',
    null,
  ],
  default: null,
  index: true,
},
```

The existing `slotId` field is left unchanged.

### AdSlot model (`backend/models/AdSlot.js`) — extended enum

```js
slotId: {
  type: String,
  enum: [
    // Legacy (4)
    'header', 'sidebar', 'content', 'footer',
    // New banner positions (8)
    'header-banner', 'header-left', 'header-right',
    'content-left', 'content-right',
    'sidebar-left', 'sidebar-right',
    'footer-banner',
  ],
  required: true,
},
```

The compound unique index `{ slotId: 1, championshipId: 1 }` is unchanged.

### `GET /api/ads/slots/:champId` — extended response

`ALL_SLOT_IDS` in `ads.js` is extended from 4 to 12 values:

```js
const ALL_SLOT_IDS = [
  // Legacy
  'header', 'sidebar', 'content', 'footer',
  // New
  'header-banner', 'header-left', 'header-right',
  'content-left', 'content-right',
  'sidebar-left', 'sidebar-right',
  'footer-banner',
];

const SLOT_LABELS = {
  header:          'Header Banner',
  sidebar:         'Sidebar',
  content:         'Content Area',
  footer:          'Footer Banner',
  'header-banner': 'Header Banner',
  'header-left':   'Header Left',
  'header-right':  'Header Right',
  'content-left':  'Content Left',
  'content-right': 'Content Right',
  'sidebar-left':  'Sidebar Left',
  'sidebar-right': 'Sidebar Right',
  'footer-banner': 'Footer Banner',
};
```

Response shape per slot entry (unchanged):
```json
{
  "slotId": "header-banner",
  "label": "Header Banner",
  "isBooked": false,
  "isAvailable": true,
  "bookedBy": null
}
```

### `POST /api/payment/verify` — extended request body

New optional field:
```
bannerPosition: string | null | undefined
```

Validation logic added before `Ad.create()`:
```js
const VALID_BANNER_POSITIONS = [
  'header-banner','header-left','header-right',
  'content-left','content-right',
  'sidebar-left','sidebar-right','footer-banner',
];

const bp = req.body.bannerPosition ?? null;
if (bp !== null && !VALID_BANNER_POSITIONS.includes(bp)) {
  return res.status(400).json({ success: false, message: `Invalid bannerPosition: "${bp}"` });
}
```

`Ad.create()` call gains: `bannerPosition: bp`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: BannerPositionSelector option completeness

*For any* render of `BannerPositionSelector`, the set of selectable option values SHALL equal exactly the eight canonical `BannerPosition` values — no more, no fewer.

**Validates: Requirements 1.1, 1.2**

---

### Property 2: Label-to-value mapping round-trip

*For any* canonical `BannerPosition` value, looking up its display label and then mapping that label back to a canonical value SHALL return the original value.

**Validates: Requirements 1.2**

---

### Property 3: InlineSlotPreview zone colour is a deterministic function of availability state

*For any* array of 8 `SlotAvailability` objects and any selected `BannerPosition` value (or `null`), the `InlineSlotPreview` SHALL colour-code each zone as a deterministic function of `(isSelected, isBooked, isAvailable)`: selected → orange highlight (exactly one zone when a position is chosen, zero when `null`); booked → red; available → green; unselected with no availability data → neutral. No two zones SHALL share the "selected" highlight simultaneously.

**Validates: Requirements 2.2, 2.3, 2.6, 8.4**

---

### Property 4: bannerPosition round-trip through payment verify

*For any* valid `BannerPosition` value submitted to `POST /api/payment/verify`, the `Ad` document created in MongoDB SHALL have `bannerPosition` equal to the submitted value.

**Validates: Requirements 4.1, 4.4, 6.1, 7.1**

---

### Property 5: Invalid bannerPosition rejected by verify route

*For any* string that is not one of the eight canonical `BannerPosition` values and is not `null`, submitting it as `bannerPosition` to `POST /api/payment/verify` SHALL return HTTP 400 and SHALL NOT create an `Ad` document.

**Validates: Requirements 6.3**

---

### Property 6: Missing or null bannerPosition defaults to null on the Ad document

*For any* `POST /api/payment/verify` request body that omits `bannerPosition` or explicitly sets it to `null`, the created `Ad` document SHALL have `bannerPosition === null`.

**Validates: Requirements 4.2, 4.5, 6.2, 7.2**

---

### Property 7: Slots endpoint returns all 8 banner positions with correct shape

*For any* `championshipId`, `GET /api/ads/slots/:champId` SHALL return a response array containing exactly one entry for each of the eight canonical `BannerPosition` values, and every entry SHALL include `slotId`, `label`, `isBooked`, `isAvailable`, and `bookedBy` fields.

**Validates: Requirements 8.1, 8.3**

---

### Property 8: Missing AdSlot treated as available

*For any* `BannerPosition` value for which no `AdSlot` document exists in MongoDB for a given `championshipId`, the `GET /api/ads/slots/:champId` endpoint SHALL return `isBooked: false` and `isAvailable: true` for that position.

**Validates: Requirements 8.2**

---

## Error Handling

| Scenario | Handling |
|---|---|
| User submits form without selecting `bannerPosition` | Inline validation error adjacent to the selector; form submission blocked |
| User clicks "Preview Position" without selecting a position | Inline warning message; modal does not open |
| `GET /api/ads/slots/:champId` returns non-200 or network error | `InlineSlotPreview` falls back to all-available state; amber warning banner shown |
| `POST /api/payment/verify` receives invalid `bannerPosition` | HTTP 400 with descriptive message; no `Ad` document created |
| `POST /api/payment/verify` receives `null` or missing `bannerPosition` | Accepted; `Ad.bannerPosition` stored as `null` |
| `Ad.create()` receives a `bannerPosition` value not in the enum | Mongoose validation error → caught by try/catch → HTTP 500 (prevented by route-level validation above) |
| Creative image not uploaded when modal opens | Placeholder graphic shown in selected zone |

---

## Testing Strategy

### Unit tests (example-based)

- `BannerPositionSelector` renders exactly 8 options plus the placeholder.
- `BannerPositionSelector` calls `setBannerPosition` with the correct canonical value on change.
- `InlineSlotPreview` renders 8 zone divs.
- `InlineSlotPreview` applies selected highlight to the correct zone and neutral style to others.
- `InlineSlotPreview` renders the creative thumbnail inside the selected zone when `previewImage` is provided.
- `InlineSlotPreview` shows the fallback warning when `fallback === true`.
- `BannerPositionModal` renders with `role="dialog"` and `aria-modal="true"`.
- `validate()` in `CreateAdPage` returns an error for `bannerPosition === null`.
- `POST /api/payment/verify` returns 400 for an invalid `bannerPosition` string.
- `POST /api/payment/verify` creates an `Ad` with `bannerPosition: null` when field is omitted.
- `GET /api/ads/slots/:champId` returns 12 entries (4 legacy + 8 new) with correct shape.

### Property-based tests

Using **fast-check** (already available in the JS ecosystem; consistent with the project's Node/React stack). Each test runs a minimum of **100 iterations**.

Tests are tagged with: `// Feature: banner-position-selector, Property N: <property text>`

- **Property 1** — Generate random renders of `BannerPositionSelector`; assert the full set of option values equals `BANNER_POSITIONS` exactly.
- **Property 2** — For any element of `BANNER_POSITIONS`, assert `labelToValue(valueToLabel(v)) === v`.
- **Property 3** — For any array of 8 `SlotAvailability` objects and any `selectedPosition` (including `null`), render `InlineSlotPreview` and assert each zone's colour class matches the deterministic `(isSelected, isBooked, isAvailable)` rule, with at most one zone in the "selected" state.
- **Property 4** — For any valid `BannerPosition`, POST to verify (with mocked `Ad.create`) and assert the created doc's `bannerPosition` equals the input.
- **Property 5** — For any string not in `BANNER_POSITIONS` and not `null`, POST to verify and assert HTTP 400 with no `Ad.create` call.
- **Property 6** — For any verify request body with `bannerPosition` omitted or `null`, assert the created doc has `bannerPosition === null`.
- **Property 7** — For any `championshipId`, mock `AdSlot.find` to return a random subset of slots, call the endpoint, and assert the response contains exactly 8 banner-position entries each with `slotId`, `label`, `isBooked`, `isAvailable`, and `bookedBy`.
- **Property 8** — For any `BannerPosition` value absent from the mocked `AdSlot.find` result, assert the response entry has `isBooked: false` and `isAvailable: true`.
