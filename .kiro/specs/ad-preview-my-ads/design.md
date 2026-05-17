n# Design Document: Ad Preview & My Ads

## Overview

This feature enhances the kGamify Brand Portal with two tightly integrated capabilities. **Feature 1 — Live Ad Preview** adds a "Preview Ad" button to `CreateAdPage.jsx` that opens a modal showing exactly how the uploaded banner will appear across all four slot positions (Header Banner, Sidebar, Content Area, Footer Banner), with colour-coded slot availability (green = available, red = booked, blue = selected). **Feature 2 — My Ads Page** introduces a new `MyAds.jsx` page reachable from the sidebar, where sponsors can view all their ads grouped by status (Active, Pending, Expired, Rejected), perform lifecycle actions (preview, edit, renew, pause, resume, delete), and see per-ad analytics (impressions, clicks).

The implementation extends the existing React + Vite + Tailwind CSS frontend and Node.js / Express + MongoDB backend. It adds four new backend routes (`GET /api/ads/my-ads`, `GET /api/ads/:id`, `PUT /api/ads/:id`, `DELETE /api/ads/:id`), a new `slotId` field on the `Ad` model, a new `AdSlot` model for slot inventory, and a new `adExpiry` background job that moves expired ads to `Expired` status and releases their slots automatically.

---

## Architecture

### High-Level System Architecture

```mermaid
graph TD
    A[CreateAdPage.jsx] -->|open preview| B[AdPreviewModal.jsx]
    B -->|GET /api/ads/slots/:champId| C[Slots API]
    C -->|read| D[(MongoDB: ad_slots)]
    A -->|POST /api/payment/verify| E[Payment API]
    E -->|write| F[(MongoDB: ads)]
    E -->|write| D

    G[Sidebar.jsx] -->|/my-ads| H[MyAds.jsx]
    H -->|GET /api/ads/my-ads| I[My Ads API]
    I -->|read| F
    H -->|DELETE /api/ads/:id| J[Delete Ad API]
    H -->|PUT /api/ads/:id| K[Update Ad API]
    J -->|write| F
    K -->|write| F

    L[Ad Expiry Job] -->|setInterval| F
    L -->|release slot| D
```

### Request / Response Flow — Ad Preview

```mermaid
sequenceDiagram
    participant U as User
    participant CAP as CreateAdPage
    participant APM as AdPreviewModal
    participant BE as Backend API
    participant DB as MongoDB

    U->>CAP: Fills form (title, brand, image, slot, plan)
    U->>CAP: Clicks "Preview Ad"
    CAP->>APM: Opens modal with formData prop
    APM->>BE: GET /api/ads/slots/:champId
    BE->>DB: query ad_slots where championshipId = champId
    DB-->>BE: slots array with availability
    BE-->>APM: { slots: [...] }
    APM->>U: Renders slot mockups (Header/Sidebar/Content/Footer)
    APM->>U: Colour-codes slots (green/red/blue)
    APM->>U: Shows ad details panel (image, title, brand, dates, plan)
    U->>APM: Clicks "Close"
    APM->>CAP: onClose()
```

### Request / Response Flow — My Ads

```mermaid
sequenceDiagram
    participant U as User
    participant MA as MyAds.jsx
    participant BE as Backend API
    participant DB as MongoDB

    U->>MA: Navigates to /my-ads
    MA->>BE: GET /api/ads/my-ads (Bearer token)
    BE->>DB: Ad.find({ ownerEmail })
    DB-->>BE: ads array
    BE-->>MA: { success, ads }
    MA->>U: Renders tabs (All / Active / Pending / Expired)
    U->>MA: Clicks "Delete Ad"
    MA->>BE: DELETE /api/ads/:id (Bearer token)
    BE->>DB: Ad.findByIdAndDelete
    DB-->>BE: deleted doc
    BE-->>MA: { success: true }
    MA->>U: Removes card from list
    U->>MA: Clicks "Pause Ad"
    MA->>BE: PUT /api/ads/:id { adStatus: 'INACTIVE' }
    BE->>DB: Ad.findByIdAndUpdate
    DB-->>BE: updated doc
    BE-->>MA: { success, ad }
    MA->>U: Updates status badge
```

---

## Components and Interfaces

### Component Tree

```
App.jsx
├── /ads              → CreateAdPage.jsx        (modified — adds Preview button)
│                         └── AdPreviewModal.jsx  (new)
│                               └── SlotMockup.jsx (new)
├── /my-ads           → MyAds.jsx               (new)
│                         ├── AdCard.jsx          (new)
│                         └── AdActionMenu.jsx    (new)
└── Sidebar.jsx       (modified — adds "See My Ads" link)
```

---

### Component: AdPreviewModal.jsx (new)

**Purpose**: Full-screen modal that shows a live preview of the ad creative across all four slot positions, with colour-coded availability indicators.

**Props interface**:
```typescript
interface AdPreviewModalProps {
  isOpen: boolean
  onClose: () => void
  formData: {
    title: string
    brandName: string
    url: string
    previewImage: string | null   // base64 data URL
    championshipId: number | null
    championshipName: string
    slotId: string | null         // 'header' | 'sidebar' | 'content' | 'footer'
    subscriptionType: 'DAILY' | 'WEEKLY' | 'MONTHLY'
    durationValue: number
    startDate: string
    endDate: string | null
    totalPrice: number | null
  }
  slots: SlotAvailability[]
}

interface SlotAvailability {
  slotId: 'header' | 'sidebar' | 'content' | 'footer'
  label: string           // 'Header Banner' | 'Sidebar' | 'Content Area' | 'Footer Banner'
  isAvailable: boolean
  isBooked: boolean
  isSelected: boolean     // true when slotId === formData.slotId
}
```

**Responsibilities**:
- Fetch slot availability from `GET /api/ads/slots/:champId` on open
- Render four slot mockup panels with colour coding
- Display ad details panel: image, title, brand, URL, championship, slot, plan, dates, price
- Simulate how the ad appears to end users in each slot position
- Close on backdrop click or "Close" button

---

### Component: SlotMockup.jsx (new)

**Purpose**: Renders a visual representation of a single ad slot within a simulated page layout.

```typescript
interface SlotMockupProps {
  slot: SlotAvailability
  previewImage: string | null
  title: string
  brandName: string
}
```

**Slot colour rules**:
- `isSelected === true` → blue border + blue badge "Your Ad"
- `isBooked === true && !isSelected` → red border + red badge "Booked"
- `isAvailable === true && !isSelected` → green border + green badge "Available"

---

### Component: MyAds.jsx (new)

**Purpose**: Full-page view listing all ads owned by the logged-in sponsor, grouped by status tabs.

**State shape**:
```typescript
interface MyAdsState {
  ads: Ad[]
  activeTab: 'all' | 'active' | 'pending' | 'expired' | 'rejected'
  loading: boolean
  error: string | null
  previewAd: Ad | null          // ad being previewed
  confirmDelete: string | null  // adId pending deletion confirmation
}
```

**Responsibilities**:
- Fetch ads from `GET /api/ads/my-ads` on mount
- Filter ads by `activeTab`
- Render `AdCard` for each ad
- Handle action callbacks: preview, edit, renew, pause, resume, delete
- Show analytics section (total impressions, total clicks, active count)

---

### Component: AdCard.jsx (new)

**Purpose**: Card component displaying a single ad's summary and action buttons.

```typescript
interface AdCardProps {
  ad: Ad
  onPreview: (ad: Ad) => void
  onEdit: (ad: Ad) => void
  onRenew: (ad: Ad) => void
  onDelete: (adId: string) => void
  onPause: (adId: string) => void
  onResume: (adId: string) => void
}
```

**Displays**: banner thumbnail, championship name, slot name, subscription plan, payment status, start date, expiry date, status badge, impressions, clicks.

**Status badge colours**:
- `Active` → green
- `Pending` → yellow/amber
- `Expired` / `INACTIVE` → gray
- `Rejected` / `ACTIVE` (legacy) → see mapping below

---

### Component: Sidebar.jsx (modified)

**Change**: Add a new nav link for "See My Ads" pointing to `/my-ads`, using `FaRectangleAd` or `FaList` icon from `react-icons/fa6`.

---

## Data Models

### MongoDB: Ad (extended)

The existing `Ad` model gains two new fields:

```javascript
// New fields added to AdSchema in backend/models/Ad.js
slotId: {
  type: String,
  enum: ['header', 'sidebar', 'content', 'footer', null],
  default: null,
  index: true,
},
adStatus: {
  // Extended enum — adds 'Expired' to existing values
  type: String,
  enum: ['ACTIVE', 'INACTIVE', 'Pending', 'Approved', 'Rejected', 'Active', 'Completed', 'Expired'],
  default: 'ACTIVE',
  index: true,
},
```

### MongoDB: AdSlot (new)

```javascript
// backend/models/AdSlot.js
{
  slotId:         { type: String, enum: ['header','sidebar','content','footer'], required: true },
  championshipId: { type: Number, required: true, index: true },
  adId:           { type: mongoose.Schema.Types.ObjectId, ref: 'Ad', default: null },
  isBooked:       { type: Boolean, default: false, index: true },
  bookedBy:       { type: String, default: null },   // ownerEmail
  bookedAt:       { type: Date, default: null },
  releasedAt:     { type: Date, default: null },
}
// collection: 'ad_slots'
// Compound unique index: { slotId: 1, championshipId: 1 }
```

**Validation rules**:
- `slotId` must be one of the four valid values
- `championshipId` must be a positive integer
- A slot can only be booked by one ad at a time (`isBooked: true` + `adId` set)

---

## API Contracts

### GET /api/ads/slots/:champId

Returns availability for all four slots for a given championship.

**Auth**: Bearer token required  
**Params**: `champId` — numeric championship ID

**Response 200**:
```json
{
  "success": true,
  "slots": [
    { "slotId": "header",  "label": "Header Banner",  "isAvailable": true,  "isBooked": false, "bookedBy": null },
    { "slotId": "sidebar", "label": "Sidebar",         "isAvailable": false, "isBooked": true,  "bookedBy": "user@example.com" },
    { "slotId": "content", "label": "Content Area",    "isAvailable": true,  "isBooked": false, "bookedBy": null },
    { "slotId": "footer",  "label": "Footer Banner",   "isAvailable": true,  "isBooked": false, "bookedBy": null }
  ]
}
```

**Response 400**: `{ "success": false, "message": "champId must be a valid number" }`

---

### GET /api/ads/my-ads

Returns all ads owned by the authenticated user, ordered by `createdAt` descending.

**Auth**: Bearer token required

**Response 200**:
```json
{
  "success": true,
  "ads": [
    {
      "_id": "64abc...",
      "title": "Summer Sale",
      "brandName": "Acme Corp",
      "url": "https://acme.com",
      "championshipId": 42,
      "championshipName": "National Chess Open 2025",
      "slotId": "header",
      "subscriptionType": "WEEKLY",
      "durationValue": 2,
      "totalPrice": 1200,
      "startDate": "2025-09-01T00:00:00.000Z",
      "endDate": "2025-09-15T00:00:00.000Z",
      "adStatus": "Active",
      "payment": { "paymentStatus": "SUCCESS" },
      "impressions": 340,
      "clicks": 12,
      "creativeImageDataUrl": "data:image/png;base64,..."
    }
  ]
}
```

---

### GET /api/ads/:id

Returns a single ad by ID. Only the owning user may fetch their own ad.

**Auth**: Bearer token required  
**Response 200**: `{ "success": true, "ad": { ...full Ad document... } }`  
**Response 403**: `{ "success": false, "message": "Forbidden" }`  
**Response 404**: `{ "success": false, "message": "Ad not found" }`

---

### PUT /api/ads/:id

Updates mutable fields of an ad (title, brandName, url, description, adStatus for pause/resume).

**Auth**: Bearer token required  
**Body** (all fields optional):
```json
{
  "title": "Updated Title",
  "brandName": "New Brand",
  "url": "https://newurl.com",
  "description": "Updated description",
  "adStatus": "INACTIVE"
}
```

**Response 200**: `{ "success": true, "ad": { ...updated Ad document... } }`  
**Response 403**: Forbidden (not owner)  
**Response 404**: Ad not found

---

### DELETE /api/ads/:id

Deletes an ad and releases its slot if one was booked.

**Auth**: Bearer token required  
**Response 200**: `{ "success": true, "message": "Ad deleted" }`  
**Response 403**: Forbidden (not owner)  
**Response 404**: Ad not found

---

## Algorithmic Pseudocode

### Algorithm 1: Open Ad Preview Modal

```pascal
PROCEDURE openAdPreview(formData)
  INPUT: formData (title, brandName, url, previewImage, championshipId, slotId, subscriptionType, durationValue, startDate, endDate, totalPrice)
  OUTPUT: renders AdPreviewModal

  SEQUENCE
    // Validate minimum required fields before opening
    IF formData.title IS EMPTY OR formData.brandName IS EMPTY THEN
      DISPLAY inline warning "Fill in title and brand name to preview"
      RETURN
    END IF

    setPreviewOpen(true)

    // Fetch slot availability if championship is selected
    IF formData.championshipId IS NOT NULL THEN
      slots ← await fetchSlots(formData.championshipId)
    ELSE
      slots ← DEFAULT_SLOTS  // all four slots shown as available
    END IF

    // Annotate each slot with isSelected flag
    FOR each slot IN slots DO
      slot.isSelected ← (slot.slotId EQUALS formData.slotId)
    END FOR

    RENDER AdPreviewModal(formData, slots)
  END SEQUENCE
END PROCEDURE
```

**Preconditions**:
- `formData` is the current form state from `CreateAdPage`
- User is authenticated (token in localStorage)

**Postconditions**:
- Modal is visible with slot mockups rendered
- Selected slot is highlighted in blue
- Booked slots are highlighted in red
- Available slots are highlighted in green

---

### Algorithm 2: Fetch Slot Availability

```pascal
FUNCTION fetchSlots(championshipId)
  INPUT: championshipId: Number
  OUTPUT: SlotAvailability[]

  SEQUENCE
    token ← localStorage.getItem('authToken')
    response ← await GET /api/ads/slots/{championshipId}
      headers: { Authorization: 'Bearer ' + token }

    IF response.ok THEN
      RETURN response.json().slots
    ELSE
      // Fallback: return all slots as available (graceful degradation)
      RETURN [
        { slotId: 'header',  label: 'Header Banner',  isAvailable: true, isBooked: false },
        { slotId: 'sidebar', label: 'Sidebar',         isAvailable: true, isBooked: false },
        { slotId: 'content', label: 'Content Area',    isAvailable: true, isBooked: false },
        { slotId: 'footer',  label: 'Footer Banner',   isAvailable: true, isBooked: false }
      ]
    END IF
  END SEQUENCE
END FUNCTION
```

**Preconditions**:
- `championshipId` is a positive integer
- Valid JWT token exists in localStorage

**Postconditions**:
- Returns exactly four slot objects (one per slot position)
- Each slot has `isAvailable`, `isBooked`, `isSelected` flags set correctly

---

### Algorithm 3: Load My Ads Page

```pascal
PROCEDURE loadMyAds()
  INPUT: none (reads JWT from localStorage)
  OUTPUT: renders ad cards grouped by status

  SEQUENCE
    setLoading(true)
    token ← localStorage.getItem('authToken')

    IF token IS NULL THEN
      navigate('/login')
      RETURN
    END IF

    response ← await GET /api/ads/my-ads
      headers: { Authorization: 'Bearer ' + token }

    IF NOT response.ok THEN
      setError('Failed to load ads')
      setLoading(false)
      RETURN
    END IF

    data ← response.json()
    setAds(data.ads)
    setLoading(false)

    // Compute analytics summary
    totalImpressions ← SUM(ad.impressions FOR ad IN data.ads)
    totalClicks      ← SUM(ad.clicks FOR ad IN data.ads)
    activeCount      ← COUNT(ad FOR ad IN data.ads WHERE ad.adStatus IN ['Active', 'ACTIVE'])
    setAnalytics({ totalImpressions, totalClicks, activeCount })
  END SEQUENCE
END PROCEDURE
```

**Preconditions**:
- User is authenticated
- Backend is reachable

**Postconditions**:
- `ads` state contains all ads for the logged-in user
- Analytics summary is computed client-side from the fetched data
- Loading spinner is hidden

---

### Algorithm 4: Delete Ad with Slot Release

```pascal
PROCEDURE deleteAd(adId)
  INPUT: adId: string (MongoDB ObjectId)
  OUTPUT: removes ad from list, releases slot

  SEQUENCE
    // Show confirmation dialog
    setConfirmDelete(adId)
    userConfirmed ← await showConfirmDialog("Delete this ad? This cannot be undone.")

    IF NOT userConfirmed THEN
      setConfirmDelete(null)
      RETURN
    END IF

    token ← localStorage.getItem('authToken')
    response ← await DELETE /api/ads/{adId}
      headers: { Authorization: 'Bearer ' + token }

    IF response.ok THEN
      setAds(prev → prev.filter(a → a._id NOT EQUALS adId))
      showToast("Ad deleted successfully", "success")
    ELSE
      data ← response.json()
      showToast(data.message OR "Failed to delete ad", "error")
    END IF

    setConfirmDelete(null)
  END SEQUENCE
END PROCEDURE
```

**Preconditions**:
- `adId` is a valid MongoDB ObjectId string
- User owns the ad (enforced server-side)

**Postconditions**:
- Ad document is removed from MongoDB
- Associated `AdSlot` document has `isBooked: false`, `adId: null`
- Ad card is removed from the UI list

---

### Algorithm 5: Pause / Resume Ad

```pascal
PROCEDURE toggleAdStatus(adId, currentStatus)
  INPUT: adId: string, currentStatus: string
  OUTPUT: updates ad status in list

  SEQUENCE
    newStatus ← IF currentStatus IN ['Active', 'ACTIVE'] THEN 'INACTIVE' ELSE 'Active'
    actionLabel ← IF newStatus EQUALS 'INACTIVE' THEN 'paused' ELSE 'resumed'

    token ← localStorage.getItem('authToken')
    response ← await PUT /api/ads/{adId}
      headers: { Authorization: 'Bearer ' + token, Content-Type: 'application/json' }
      body: { adStatus: newStatus }

    IF response.ok THEN
      data ← response.json()
      setAds(prev → prev.map(a → IF a._id EQUALS adId THEN data.ad ELSE a))
      showToast("Ad " + actionLabel, "success")
    ELSE
      showToast("Failed to update ad status", "error")
    END IF
  END SEQUENCE
END PROCEDURE
```

**Preconditions**:
- `adId` is valid and owned by the current user
- `currentStatus` is the current `adStatus` value

**Postconditions**:
- Ad `adStatus` is toggled between active and inactive states
- UI card updates status badge without page reload

---

### Algorithm 6: Auto-Expiry Background Job (Backend)

```pascal
PROCEDURE runAdExpiryJob()
  INPUT: none (runs on interval)
  OUTPUT: updates expired ads, releases slots

  SEQUENCE
    now ← new Date()

    // Find all ads past their endDate that are still in an active-like state
    expiredAds ← await Ad.find({
      adStatus: { $in: ['Active', 'ACTIVE', 'Approved'] },
      endDate: { $lte: now }
    })

    FOR each ad IN expiredAds DO
      // Update ad status to Expired
      await Ad.updateOne(
        { _id: ad._id },
        { $set: { adStatus: 'Expired' } }
      )

      // Release the slot if one was booked
      IF ad.slotId IS NOT NULL AND ad.championshipId IS NOT NULL THEN
        await AdSlot.updateOne(
          { slotId: ad.slotId, championshipId: ad.championshipId },
          { $set: { isBooked: false, adId: null, releasedAt: now } }
        )
      END IF
    END FOR

    IF expiredAds.length > 0 THEN
      LOG "Expired " + expiredAds.length + " ads and released their slots"
    END IF
  END SEQUENCE
END PROCEDURE
```

**Preconditions**:
- MongoDB is connected
- `Ad` and `AdSlot` models are available

**Postconditions**:
- All ads with `endDate <= now` have `adStatus: 'Expired'`
- All associated `AdSlot` documents have `isBooked: false`
- Expired ads stop rendering in the public championship view

**Loop Invariant**: For every ad processed in the loop, the ad's `adStatus` is set to `'Expired'` and its slot (if any) is released before moving to the next ad.

---

### Algorithm 7: Slot Availability API Handler (Backend)

```pascal
FUNCTION getSlotAvailability(req, res)
  INPUT: req.params.champId
  OUTPUT: JSON response with four slot objects

  SEQUENCE
    champId ← Number(req.params.champId)

    IF Number.isNaN(champId) THEN
      RETURN res.status(400).json({ success: false, message: 'champId must be a valid number' })
    END IF

    // Fetch or initialise slots for this championship
    existingSlots ← await AdSlot.find({ championshipId: champId }).lean()

    ALL_SLOT_IDS ← ['header', 'sidebar', 'content', 'footer']
    SLOT_LABELS  ← { header: 'Header Banner', sidebar: 'Sidebar', content: 'Content Area', footer: 'Footer Banner' }

    result ← []
    FOR each slotId IN ALL_SLOT_IDS DO
      existing ← existingSlots.find(s → s.slotId EQUALS slotId)
      IF existing IS NOT NULL THEN
        result.push({
          slotId:      existing.slotId,
          label:       SLOT_LABELS[slotId],
          isAvailable: NOT existing.isBooked,
          isBooked:    existing.isBooked,
          bookedBy:    existing.bookedBy
        })
      ELSE
        // Slot not yet in DB → treat as available
        result.push({
          slotId:      slotId,
          label:       SLOT_LABELS[slotId],
          isAvailable: true,
          isBooked:    false,
          bookedBy:    null
        })
      END IF
    END FOR

    RETURN res.status(200).json({ success: true, slots: result })
  END SEQUENCE
END FUNCTION
```

**Preconditions**:
- `champId` is provided as a URL parameter
- User is authenticated (requireAuth middleware applied)

**Postconditions**:
- Response always contains exactly four slot objects
- `isAvailable` is the logical negation of `isBooked`
- Slots not yet in the database are returned as available

---

## Key Functions with Formal Specifications

### Frontend: `openAdPreview(formData)`

```javascript
function openAdPreview(formData: FormData): void
```

**Preconditions**:
- `formData.title` is a non-empty string
- `formData.brandName` is a non-empty string
- `formData.previewImage` may be null (preview still opens without image)

**Postconditions**:
- `previewOpen` state is `true`
- `previewSlots` state contains exactly four slot objects
- If `formData.slotId` is set, exactly one slot has `isSelected === true`

---

### Frontend: `fetchMyAds(token)`

```javascript
async function fetchMyAds(token: string): Promise<Ad[]>
```

**Preconditions**:
- `token` is a valid non-expired JWT string

**Postconditions**:
- Returns array of `Ad` objects sorted by `createdAt` descending
- Each `Ad` object contains all fields needed for `AdCard` rendering
- On network error, throws with descriptive message

---

### Frontend: `filterAdsByTab(ads, tab)`

```javascript
function filterAdsByTab(ads: Ad[], tab: TabId): Ad[]
```

**Preconditions**:
- `ads` is a non-null array (may be empty)
- `tab` is one of `'all' | 'active' | 'pending' | 'expired' | 'rejected'`

**Postconditions**:
- Returns a subset of `ads` matching the tab filter
- `'all'` tab returns the full array unchanged
- `'active'` tab returns ads where `adStatus IN ['Active', 'ACTIVE']`
- `'pending'` tab returns ads where `adStatus === 'Pending'`
- `'expired'` tab returns ads where `adStatus IN ['Expired', 'INACTIVE', 'Completed']`
- `'rejected'` tab returns ads where `adStatus === 'Rejected'`
- Result is never null (empty array if no matches)

**Loop Invariant**: For each ad examined, it is included in the result if and only if its `adStatus` matches the tab's filter criteria.

---

### Backend: `getMyAds(req, res)`

```javascript
async function getMyAds(req: Request, res: Response): Promise<void>
```

**Preconditions**:
- `req.user.email` is set by `requireAuth` middleware
- MongoDB connection is active

**Postconditions**:
- Returns HTTP 200 with `{ success: true, ads: Ad[] }` sorted by `createdAt` descending
- Only ads where `ownerEmail === req.user.email` are returned
- Returns HTTP 500 with error message on database failure

---

### Backend: `deleteAd(req, res)`

```javascript
async function deleteAd(req: Request, res: Response): Promise<void>
```

**Preconditions**:
- `req.params.id` is a valid MongoDB ObjectId string
- `req.user.email` is set by `requireAuth` middleware

**Postconditions**:
- If ad exists and `ownerEmail === req.user.email`: ad is deleted, slot is released, HTTP 200 returned
- If ad does not exist: HTTP 404 returned
- If `ownerEmail !== req.user.email`: HTTP 403 returned, ad is NOT deleted
- Slot release is atomic with ad deletion (both in same async block)

---

### Backend: `updateAd(req, res)`

```javascript
async function updateAd(req: Request, res: Response): Promise<void>
```

**Preconditions**:
- `req.params.id` is a valid MongoDB ObjectId string
- `req.user.email` is set by `requireAuth` middleware
- `req.body` contains at least one mutable field

**Postconditions**:
- Only fields `title`, `brandName`, `url`, `description`, `adStatus` may be updated
- `ownerEmail`, `championshipId`, `slotId`, `payment`, `createdAt` are immutable via this endpoint
- Returns updated `Ad` document in response
- Returns HTTP 403 if caller does not own the ad

---

## Example Usage

### Example 1: Opening the Ad Preview from CreateAdPage

```javascript
// In CreateAdPage.jsx — new Preview button handler
const handlePreviewClick = async () => {
  // Fetch slots for the selected championship
  let slots = DEFAULT_SLOTS
  if (sponsorship?.championshipId) {
    const token = localStorage.getItem('authToken')
    const res = await fetch(
      `http://localhost:5000/api/ads/slots/${sponsorship.championshipId}`,
      { headers: { Authorization: `Bearer ${token}` } }
    )
    if (res.ok) {
      const data = await res.json()
      slots = data.slots
    }
  }

  // Annotate selected slot
  const annotatedSlots = slots.map(s => ({
    ...s,
    isSelected: s.slotId === selectedSlot,
  }))

  setPreviewSlots(annotatedSlots)
  setPreviewOpen(true)
}

// JSX — Preview button added next to Pay & Submit
<button onClick={handlePreviewClick} className="...">
  👁️ Preview Ad
</button>
```

---

### Example 2: Rendering an AdCard in MyAds.jsx

```javascript
// AdCard.jsx
const AdCard = ({ ad, onPreview, onEdit, onRenew, onDelete, onPause, onResume }) => {
  const statusConfig = {
    Active:    { color: 'bg-green-100 text-green-700',  label: 'Active' },
    ACTIVE:    { color: 'bg-green-100 text-green-700',  label: 'Active' },
    Pending:   { color: 'bg-yellow-100 text-yellow-700', label: 'Pending' },
    Expired:   { color: 'bg-gray-100 text-gray-600',    label: 'Expired' },
    INACTIVE:  { color: 'bg-gray-100 text-gray-600',    label: 'Inactive' },
    Completed: { color: 'bg-gray-100 text-gray-600',    label: 'Completed' },
    Rejected:  { color: 'bg-red-100 text-red-700',      label: 'Rejected' },
  }
  const badge = statusConfig[ad.adStatus] || statusConfig.Pending

  return (
    <div className="bg-white rounded-2xl shadow-md border border-gray-100 overflow-hidden">
      {/* Banner image */}
      <div className="h-40 bg-orange-50 flex items-center justify-center overflow-hidden">
        {ad.creativeImageDataUrl
          ? <img src={ad.creativeImageDataUrl} alt={ad.title} className="w-full h-full object-cover" />
          : <span className="text-4xl">🖼️</span>
        }
      </div>
      {/* Details */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h3 className="font-bold text-gray-800 text-base">{ad.title}</h3>
          <span className={`text-xs font-semibold px-2 py-1 rounded-full ${badge.color}`}>
            {badge.label}
          </span>
        </div>
        <p className="text-sm text-gray-500 mb-1">{ad.brandName}</p>
        <p className="text-xs text-gray-400 mb-3">
          {ad.subscriptionType} · {new Date(ad.startDate).toLocaleDateString()} → {new Date(ad.endDate).toLocaleDateString()}
        </p>
        {/* Analytics */}
        <div className="flex gap-4 text-xs text-gray-500 mb-4">
          <span>👁️ {ad.impressions} impressions</span>
          <span>🖱️ {ad.clicks} clicks</span>
        </div>
        {/* Actions */}
        <div className="flex flex-wrap gap-2">
          <button onClick={() => onPreview(ad)} className="text-xs px-3 py-1.5 rounded-lg bg-blue-50 text-blue-600 hover:bg-blue-100">Preview</button>
          <button onClick={() => onEdit(ad)} className="text-xs px-3 py-1.5 rounded-lg bg-orange-50 text-orange-600 hover:bg-orange-100">Edit</button>
          {['Active','ACTIVE'].includes(ad.adStatus) && (
            <button onClick={() => onPause(ad._id)} className="text-xs px-3 py-1.5 rounded-lg bg-yellow-50 text-yellow-600 hover:bg-yellow-100">Pause</button>
          )}
          {ad.adStatus === 'INACTIVE' && (
            <button onClick={() => onResume(ad._id)} className="text-xs px-3 py-1.5 rounded-lg bg-green-50 text-green-600 hover:bg-green-100">Resume</button>
          )}
          {['Expired','Completed'].includes(ad.adStatus) && (
            <button onClick={() => onRenew(ad)} className="text-xs px-3 py-1.5 rounded-lg bg-purple-50 text-purple-600 hover:bg-purple-100">Renew</button>
          )}
          <button onClick={() => onDelete(ad._id)} className="text-xs px-3 py-1.5 rounded-lg bg-red-50 text-red-600 hover:bg-red-100">Delete</button>
        </div>
      </div>
    </div>
  )
}
```

---

### Example 3: Backend — GET /api/ads/my-ads handler

```javascript
// In backend/routes/ads.js — new route
router.get('/my-ads', requireAuth, async (req, res) => {
  try {
    const ownerEmail = req.user.email
    const ads = await Ad.find({ ownerEmail }).sort({ createdAt: -1 }).lean()
    return res.json({ success: true, ads })
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Failed to fetch ads' })
  }
})
```

---

### Example 4: Backend — DELETE /api/ads/:id with slot release

```javascript
// In backend/routes/ads.js — new route
router.delete('/:id', requireAuth, async (req, res) => {
  try {
    const ad = await Ad.findById(req.params.id)
    if (!ad) return res.status(404).json({ success: false, message: 'Ad not found' })
    if (ad.ownerEmail !== req.user.email) return res.status(403).json({ success: false, message: 'Forbidden' })

    // Release slot if one was booked
    if (ad.slotId && ad.championshipId) {
      await AdSlot.updateOne(
        { slotId: ad.slotId, championshipId: ad.championshipId },
        { $set: { isBooked: false, adId: null, releasedAt: new Date() } }
      )
    }

    await Ad.findByIdAndDelete(req.params.id)
    return res.json({ success: true, message: 'Ad deleted' })
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message || 'Failed to delete ad' })
  }
})
```

---

## Error Handling

### Error Scenario 1: Preview Opened Without Required Fields

**Condition**: User clicks "Preview Ad" before filling in title or brand name  
**Response**: Show inline warning "Fill in title and brand name to preview" — do NOT open modal  
**Recovery**: User fills in the required fields and clicks Preview again

---

### Error Scenario 2: Slot Availability Fetch Fails

**Condition**: `GET /api/ads/slots/:champId` returns a network error or non-200 status  
**Response**: Modal opens with all four slots shown as "Available" (graceful degradation) and a subtle notice "Slot availability could not be loaded"  
**Recovery**: User can still preview the ad layout; slot colours default to green

---

### Error Scenario 3: My Ads Fetch Fails

**Condition**: `GET /api/ads/my-ads` returns an error (network failure, expired token)  
**Response**: Show error state with message and "Retry" button; if token expired, redirect to `/login`  
**Recovery**: User clicks Retry or re-authenticates

---

### Error Scenario 4: Delete Fails (Forbidden)

**Condition**: `DELETE /api/ads/:id` returns HTTP 403 (user does not own the ad)  
**Response**: Show toast "You do not have permission to delete this ad"  
**Recovery**: No action taken; ad remains in list

---

### Error Scenario 5: Pause/Resume Fails

**Condition**: `PUT /api/ads/:id` returns an error  
**Response**: Show toast "Failed to update ad status — please try again"  
**Recovery**: Ad status badge reverts to its previous value in the UI

---

### Error Scenario 6: Ad Already Expired When Trying to Pause

**Condition**: User tries to pause an ad whose `endDate` has already passed  
**Response**: Backend returns HTTP 400 "Cannot pause an expired ad"; frontend shows toast  
**Recovery**: User can only renew or delete the expired ad

---

### Error Scenario 7: Slot Already Booked When Submitting Ad

**Condition**: Between preview and payment, another user books the same slot  
**Response**: `POST /api/payment/verify` returns HTTP 409 "Slot already booked"; frontend shows error toast  
**Recovery**: User is prompted to select a different slot and re-preview

---

## Testing Strategy

### Unit Testing Approach

Test pure utility functions in isolation:
- `filterAdsByTab(ads, tab)` — all five tab values, empty array, mixed statuses
- `computeSlotColour(slot)` — all combinations of `isSelected`, `isBooked`, `isAvailable`
- `formatAdStatus(adStatus)` — all eight valid status values, unknown value fallback
- Backend `getSlotAvailability(champId)` — mock DB, test all-available, partial-booked, all-booked
- Backend `deleteAd` — mock DB, test owner match, non-owner rejection, slot release

### Property-Based Testing Approach

**Property Test Library**: fast-check (already in the JS ecosystem)

Key properties to verify:
- `filterAdsByTab(ads, 'all')` always returns the same array length as input
- For any `ads` array, the sum of counts across all non-'all' tabs equals `ads.length` (no ad is double-counted or lost)
- `computeSlotColour` returns exactly one of three colours for any valid slot input
- For any championship, `GET /api/ads/slots/:champId` always returns exactly four slot objects
- After `DELETE /api/ads/:id` succeeds, a subsequent `GET /api/ads/my-ads` never includes that ad

### Integration Testing Approach

- Full preview flow: fill form → click Preview → assert modal opens with correct slot colours
- Full My Ads flow: create ad via payment → navigate to `/my-ads` → assert ad appears in Pending tab
- Delete flow: create ad → delete → assert ad removed from list and slot released in DB
- Expiry job: seed ad with `endDate` in the past → run job → assert `adStatus === 'Expired'` and slot released

---

## Performance Considerations

- `GET /api/ads/my-ads` returns all ads for a user. For users with many ads, add server-side pagination (`?page=1&limit=20`) in a future iteration. The current design returns all ads since typical sponsor accounts have fewer than 50 ads.
- `creativeImageDataUrl` (base64) is already stored in MongoDB per the existing `Ad` model. The My Ads page renders thumbnails using the stored data URL — no additional file hosting is needed.
- The slot availability query (`AdSlot.find({ championshipId })`) is lightweight (at most four documents per championship). The compound index `{ slotId: 1, championshipId: 1 }` ensures O(1) lookups.
- The auto-expiry job runs every 60 seconds (configurable via `AD_EXPIRY_INTERVAL_MS` env var, already in `server.js`). The query uses the existing `{ adStatus: 1, endDate: 1 }` index on the `ads` collection.
- The `AdPreviewModal` fetches slot data only when opened, not on every form change — avoiding unnecessary API calls.

---

## Security Considerations

- All new backend routes (`GET /api/ads/my-ads`, `GET /api/ads/:id`, `PUT /api/ads/:id`, `DELETE /api/ads/:id`) require a valid JWT Bearer token via the existing `requireAuth` middleware.
- `GET /api/ads/slots/:champId` requires authentication to prevent unauthenticated enumeration of slot booking data.
- `PUT /api/ads/:id` and `DELETE /api/ads/:id` enforce ownership: the `ownerEmail` on the `Ad` document must match `req.user.email` from the JWT payload. This prevents horizontal privilege escalation.
- The `PUT /api/ads/:id` handler uses an explicit allowlist of mutable fields (`title`, `brandName`, `url`, `description`, `adStatus`) and ignores all other fields in `req.body` to prevent mass-assignment attacks.
- `adStatus` values accepted by `PUT /api/ads/:id` are restricted to `['ACTIVE', 'INACTIVE']` for the pause/resume flow — sponsors cannot self-approve or self-activate sponsorship ads.
- `creativeImageDataUrl` is stored as a base64 string. The existing 50 MB `express.json` limit in `server.js` caps upload size. The frontend enforces a 10 MB file size check before encoding.

---

## Dependencies

**Backend (new)**:
- `AdSlot` model — new file `backend/models/AdSlot.js` (uses existing `mongoose`)
- New routes added to `backend/routes/ads.js` — no new npm packages

**Frontend (new)**:
- `MyAds.jsx`, `AdCard.jsx`, `AdPreviewModal.jsx`, `SlotMockup.jsx` — new files in `src/components/`
- `react-icons/fa6` — already installed (used in `Sidebar.jsx`)
- No new npm packages required

**Routing**:
- New route `/my-ads` added to `App.jsx`
- New sidebar link added to `Sidebar.jsx`

---

## Correctness Properties

### Property 1: Slot Colour Exclusivity

*For any* slot object, exactly one of the three colour states (blue/selected, red/booked, green/available) SHALL be applied. A slot cannot simultaneously be selected and booked-by-another, or available and booked.

**Validates: Requirements 2.1, 2.2, 2.3, 2.4** (Live Slot Visualization — slot colour coding)

---

### Property 2: Slot Count Invariant

*For any* championship ID, `GET /api/ads/slots/:champId` SHALL always return exactly four slot objects — one for each of `header`, `sidebar`, `content`, and `footer` — regardless of how many slots are currently booked.

**Validates: Requirements 9.2, 9.3** (Slot availability API — four fixed slot positions)

---

### Property 3: Tab Filter Completeness

*For any* array of ads, the union of ads returned by the `active`, `pending`, `expired`, and `rejected` tab filters SHALL equal the full set of ads returned by the `all` tab. No ad SHALL appear in more than one non-'all' tab.

**Validates: Requirements 3.3, 3.4, 3.5, 3.6, 3.7, 3.8** (My Ads page — status-based grouping)

---

### Property 4: Ownership Enforcement on Mutation

*For any* authenticated user U and ad A where `A.ownerEmail !== U.email`, calls to `PUT /api/ads/A._id` and `DELETE /api/ads/A._id` SHALL always return HTTP 403 and SHALL NOT modify or delete the ad document.

**Validates: Requirements 12.5, 13.5, 17.3** (Backend security — ownership enforcement)

---

### Property 5: Slot Release on Ad Deletion

*For any* ad A with a non-null `slotId` and `championshipId`, after a successful `DELETE /api/ads/A._id`, the corresponding `AdSlot` document SHALL have `isBooked: false` and `adId: null`.

**Validates: Requirements 13.3, 13.4** (Delete Ad action — slot inventory consistency)

---

### Property 6: Expiry Job Completeness

*For any* ad A where `A.endDate <= now` and `A.adStatus IN ['Active', 'ACTIVE', 'Approved']`, after the next expiry job run, `A.adStatus` SHALL be `'Expired'` and its slot (if any) SHALL be released.

**Validates: Requirements 16.2, 16.3, 16.4, 16.5** (Auto-expiry logic — status transition and slot release)

---

### Property 7: Preview Does Not Mutate State

*For any* form state before opening `AdPreviewModal`, the form state SHALL be identical after closing the modal. The preview is read-only and SHALL NOT modify `title`, `brandName`, `url`, `previewImage`, `slotId`, `subscriptionType`, `durationValue`, `startDate`, or any other form field.

**Validates: Requirements 1.6** (Ad Preview — non-destructive read-only preview)

---

### Property 8: My Ads Isolation

*For any* two users U1 and U2, `GET /api/ads/my-ads` for U1 SHALL never return ads where `ownerEmail === U2.email`. Each user's ad list is strictly isolated by their authenticated email.

**Validates: Requirements 10.2, 10.4** (My Ads API — per-user data isolation)

---

### Property 9: Status Badge Mapping Exhaustiveness

*For any* valid `adStatus` value in the system (`'Active'`, `'ACTIVE'`, `'Pending'`, `'Expired'`, `'INACTIVE'`, `'Completed'`, `'Rejected'`, `'Approved'`), the `AdCard` component SHALL render a non-null status badge with a defined colour and label. No valid status value SHALL result in a missing or unstyled badge.

**Validates: Requirements 5.2, 5.3** (Status Badges — colour-coded status display)

---

### Property 10: Immutable Fields on Update

*For any* `PUT /api/ads/:id` request, the fields `ownerEmail`, `championshipId`, `slotId`, `payment`, and `createdAt` SHALL remain unchanged in the database regardless of what values are supplied in the request body.

**Validates: Requirements 12.3, 12.4, 17.4** (Update Ad — mass-assignment prevention)
