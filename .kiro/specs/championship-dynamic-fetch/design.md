# Design Document: Championship Dynamic Fetch

## Overview

Replace the hardcoded static `championships` array in `ChampionshipPage.jsx` with a dynamic data-fetching system that retrieves championship data from the backend API at `http://localhost:5000/api/championships`. The component will use React's `useEffect` and `useState` hooks to manage async data loading, loading state, and error state, while keeping the existing UI design completely unchanged.

## Architecture

```mermaid
graph TD
    A[ChampionshipPage.jsx] -->|useEffect on mount| B[fetch API call]
    B -->|GET /api/championships| C[Backend: http://localhost:5000]
    C -->|JSON response| D[championships array]
    D -->|setState| E[championships state]
    E -->|championships.map| F[Table Rows Rendered]

    A -->|loading = true| G[Loading Spinner/Message]
    A -->|error != null| H[Error Message UI]
    A -->|loading = false, no error| F
```

## Component State Design

The `ChampionshipPage` component manages three pieces of state:

| State Variable | Type | Initial Value | Purpose |
|---|---|---|---|
| `championships` | `Array` | `[]` | Holds fetched championship objects |
| `loading` | `boolean` | `true` | Controls loading UI visibility |
| `error` | `string \| null` | `null` | Holds error message if fetch fails |

## Data Flow

```mermaid
sequenceDiagram
    participant C as ChampionshipPage
    participant API as Backend API
    
    C->>C: Mount (useEffect runs)
    C->>C: setLoading(true)
    C->>API: GET /api/championships
    
    alt Success
        API-->>C: 200 OK + JSON array
        C->>C: setChampionships(data)
        C->>C: setLoading(false)
    else Network/Server Error
        API-->>C: Error / non-OK status
        C->>C: setError("Failed to fetch championships")
        C->>C: setLoading(false)
    end
    
    C->>C: Render based on state
```

## API Contract

**Endpoint:** `GET http://localhost:5000/api/championships`

**Expected Response (200 OK):**
```json
[
  {
    "championship_id": 1,
    "championship_name": "KG Coding Championship 2025",
    "category": "Coding",
    "start_date": "2025-10-01",
    "end_date": "2025-10-10",
    "sponsorship_status": "Not Booked"
  }
]
```

**Field Mapping — API → Component:**

| API Field | Used As | Notes |
|---|---|---|
| `championship_id` | `key` prop, booking handler id | Unique identifier |
| `championship_name` | Championship name display | Replaces `champ.name` |
| `category` | Available for display/filtering | New field |
| `start_date` | Start date column | Replaces `champ.startDate` |
| `end_date` | End date column | Replaces `champ.endDate` |
| `sponsorship_status` | Sponsorship badge + button logic | Replaces `champ.sponsorshipBooked` boolean |

**Sponsorship Status Mapping:**
- `"Booked"` → show green "✓ Booked" badge, show "Already Booked" text in action column
- Any other value (e.g. `"Not Booked"`, `"Available"`) → show red "✗ Not Booked" badge, show "Book Me as Sponsor" button

## Components and Interfaces

### ChampionshipPage (modified)

**Purpose:** Main list view — fetches and displays all championships dynamically.

**State interface:**
```jsx
const [championships, setChampionships] = useState([]);  // fetched data
const [loading, setLoading]             = useState(true); // fetch in progress
const [error, setError]                 = useState(null); // fetch error message
```

**Fetch logic (useEffect):**
```jsx
useEffect(() => {
  const fetchChampionships = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/championships');
      if (!response.ok) {
        throw new Error(`Server error: ${response.status}`);
      }
      const data = await response.json();
      setChampionships(data);
    } catch (err) {
      setError(err.message || 'Failed to fetch championships');
    } finally {
      setLoading(false);
    }
  };

  fetchChampionships();
}, []); // empty deps → runs once on mount
```

**Render logic:**
```jsx
if (loading) return <LoadingState />;
if (error)   return <ErrorState message={error} />;
return <ChampionshipTable championships={championships} />;
```

### SponsorshipBookingPage (unchanged)

This sub-component is not affected by this feature. It retains its existing static `bookingSlots` state and all existing logic. The only change is that the `championship` prop it receives will now contain API field names (`championship_name`, `start_date`, `end_date`) instead of the old static field names (`name`, `startDate`, `endDate`).

## Loading State UI

Displayed while `loading === true`. Preserves the page layout (sidebar offset, background):

```jsx
<div className="p-6 ml-[250px] bg-gray-50 min-h-screen flex items-center justify-center">
  <div className="text-center">
    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-orange-500 mx-auto mb-4"></div>
    <p className="text-gray-600 text-lg">Loading championships...</p>
  </div>
</div>
```

## Error State UI

Displayed when `error !== null`. Preserves the page layout:

```jsx
<div className="p-6 ml-[250px] bg-gray-50 min-h-screen flex items-center justify-center">
  <div className="text-center bg-white p-8 rounded-xl shadow-md">
    <p className="text-red-500 text-xl font-semibold mb-2">Failed to load championships</p>
    <p className="text-gray-500">{error}</p>
    <button onClick={retry} className="mt-4 bg-orange-500 text-white px-4 py-2 rounded-lg">
      Retry
    </button>
  </div>
</div>
```

## Summary Cards (Dynamic)

The three summary cards at the bottom of the page currently reference the static array. They must be updated to use the fetched `championships` state and the `sponsorship_status` field:

```jsx
// Total Championships
championships.length

// Booked Sponsorships
championships.filter(c => c.sponsorship_status === 'Booked').length

// Available Sponsorships
championships.filter(c => c.sponsorship_status !== 'Booked').length
```

## Error Handling

| Scenario | Handling |
|---|---|
| Network unreachable | `catch` block sets `error` state with message |
| Non-2xx HTTP status | `if (!response.ok)` throws, caught by `catch` block |
| Empty array response | Renders table with no rows (no special handling needed) |
| Malformed JSON | `response.json()` rejects, caught by `catch` block |

## Testing Strategy

### Unit Testing Approach

- Mock `fetch` using `jest.fn()` or `vi.fn()` (Vitest)
- Test that loading state is shown initially
- Test that championship rows render after successful fetch
- Test that error message renders when fetch fails
- Test that summary card counts are correct

### Integration Testing Approach

- Start backend with seeded championship data
- Verify the table renders the correct number of rows
- Verify sponsorship status badges match the API data

## Dependencies

- React 18+ (`useState`, `useEffect`) — already in project
- Native `fetch` API — no new dependencies required
- Backend endpoint `GET /api/championships` — must be implemented in `backend/routes/`
