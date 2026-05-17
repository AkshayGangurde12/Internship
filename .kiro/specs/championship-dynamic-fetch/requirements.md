# Requirements: Championship Dynamic Fetch

## Introduction

This feature replaces the hardcoded static `championships` array in `ChampionshipPage.jsx` with a dynamic fetch system. Championship data will be retrieved from the backend API at `http://localhost:5000/api/championships` using React's `useEffect` and `useState` hooks. The existing UI design must remain visually identical.

---

## Requirements

### 1. Remove Static Data

**User Story:** As a developer, I want all hardcoded championship arrays removed from `ChampionshipPage.jsx` so that the component no longer contains stale, manually maintained data.

#### Acceptance Criteria

- 1.1: The static `championships` array defined at the module level in `ChampionshipPage.jsx` MUST be deleted.
- 1.2: No hardcoded championship objects (with fields like `id`, `name`, `startDate`, etc.) SHALL remain in the component file.
- 1.3: The commented-out first version of the static array (at the top of the file) MUST also be removed.

---

### 2. Dynamic Fetch with useEffect and useState

**User Story:** As a developer, I want the component to fetch championship data from the backend API on mount so that the displayed data is always current.

#### Acceptance Criteria

- 2.1: The component MUST declare a `championships` state variable initialised to an empty array using `useState([])`.
- 2.2: The component MUST declare a `loading` state variable initialised to `true` using `useState(true)`.
- 2.3: The component MUST declare an `error` state variable initialised to `null` using `useState(null)`.
- 2.4: A `useEffect` hook with an empty dependency array MUST trigger the fetch exactly once when the component mounts.
- 2.5: The fetch MUST target `http://localhost:5000/api/championships` using the native `fetch` API.
- 2.6: On a successful response (`response.ok === true`), the component MUST call `setChampionships(data)` with the parsed JSON array.
- 2.7: On any error (network failure or non-2xx status), the component MUST call `setError(message)` with a descriptive error string.
- 2.8: `setLoading(false)` MUST be called in a `finally` block so it executes regardless of success or failure.

---

### 3. Loading State

**User Story:** As a user, I want to see a loading indicator while championship data is being fetched so that I know the page is working.

#### Acceptance Criteria

- 3.1: While `loading === true`, the component MUST render a loading indicator instead of the table.
- 3.2: The loading UI MUST preserve the page layout (sidebar offset `ml-[250px]`, `bg-gray-50`, `min-h-screen`).
- 3.3: The loading indicator MUST include a visible spinner and the text "Loading championships...".

---

### 4. Error State

**User Story:** As a user, I want to see a clear error message if the data fails to load so that I understand something went wrong.

#### Acceptance Criteria

- 4.1: When `error !== null`, the component MUST render an error message UI instead of the table.
- 4.2: The error UI MUST display the error message string stored in the `error` state.
- 4.3: The error UI MUST preserve the page layout (sidebar offset, background).
- 4.4: The error UI MUST include a "Retry" button that re-triggers the fetch.

---

### 5. Dynamic Table Rendering

**User Story:** As a user, I want the championship table to display data fetched from the API so that I always see up-to-date information.

#### Acceptance Criteria

- 5.1: The table body MUST use `championships.map()` to render rows from the fetched array.
- 5.2: Each row MUST use `championship_id` as the React `key` prop.
- 5.3: The championship name column MUST display `championship_name` from the API response.
- 5.4: The start date column MUST display `start_date` formatted with `toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })`.
- 5.5: The end date column MUST display `end_date` formatted with the same locale options.
- 5.6: The sponsorship status badge MUST show green "✓ Booked" when `sponsorship_status === 'Booked'`, and red "✗ Not Booked" otherwise.
- 5.7: The "Book Me as Sponsor" button MUST appear when `sponsorship_status !== 'Booked'`; "Already Booked" text MUST appear when `sponsorship_status === 'Booked'`.

---

### 6. Summary Cards (Dynamic)

**User Story:** As a user, I want the summary cards at the bottom of the page to reflect the fetched data so that the counts are accurate.

#### Acceptance Criteria

- 6.1: The "Total Championships" card MUST display `championships.length`.
- 6.2: The "Booked Sponsorships" card MUST display the count of items where `sponsorship_status === 'Booked'`.
- 6.3: The "Available Sponsorships" card MUST display the count of items where `sponsorship_status !== 'Booked'`.

---

### 7. Preserve Existing UI Design

**User Story:** As a user, I want the visual appearance of the page to remain exactly the same after the refactor so that my experience is unaffected.

#### Acceptance Criteria

- 7.1: All existing Tailwind CSS class names on the table, headers, rows, badges, and buttons MUST be preserved unchanged.
- 7.2: The table column structure (Sr. No., List of Championship, Start Date, End Date, Sponsorship, Sponsorship Start Date, Sponsorship End Date, Book Me as Sponsor) MUST remain identical.
- 7.3: The `SponsorshipBookingPage` sub-component and its navigation logic MUST remain functionally unchanged.
- 7.4: The `handleSponsorshipBooking` function MUST continue to navigate to the booking view using the selected championship's data.

---

### 8. Backend API Endpoint

**User Story:** As a developer, I want a backend route that serves championship data so that the frontend can fetch it dynamically.

#### Acceptance Criteria

- 8.1: A `GET /api/championships` route MUST be created in the backend.
- 8.2: The route MUST return a JSON array of championship objects.
- 8.3: Each object in the response MUST include the fields: `championship_id`, `championship_name`, `category`, `start_date`, `end_date`, `sponsorship_status`.
- 8.4: The route MUST be registered in `backend/server.js`.
- 8.5: The route MUST respond with HTTP 200 on success.
