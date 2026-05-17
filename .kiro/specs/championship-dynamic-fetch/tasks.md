# Tasks: Championship Dynamic Fetch

## Task List

- [x] 1. Create backend championships route
  - [x] 1.1 Create `backend/routes/championships.js` with a `GET /` handler that returns a JSON array of championship objects with fields: `championship_id`, `championship_name`, `category`, `start_date`, `end_date`, `sponsorship_status`
  - [x] 1.2 Register the route in `backend/server.js` as `app.use('/api/championships', require('./routes/championships'))`
  - **Requirement refs:** 8.1, 8.2, 8.3, 8.4, 8.5

- [x] 2. Refactor ChampionshipPage.jsx — remove static data and add state
  - [x] 2.1 Delete the static `championships` array (both the active one and the commented-out first version) from `ChampionshipPage.jsx`
  - [x] 2.2 Add `useState` imports if not already present; add `useEffect` to the import
  - [x] 2.3 Declare `championships`, `loading`, and `error` state variables with correct initial values (`[]`, `true`, `null`)
  - **Requirement refs:** 1.1, 1.2, 1.3, 2.1, 2.2, 2.3

- [x] 3. Implement fetch logic with useEffect
  - [x] 3.1 Add a `useEffect` with empty dependency array that calls an async `fetchChampionships` function
  - [x] 3.2 Inside the function: call `fetch('http://localhost:5000/api/championships')`, check `response.ok`, parse JSON, call `setChampionships(data)`
  - [x] 3.3 Add `catch` block that calls `setError(err.message || 'Failed to fetch championships')`
  - [x] 3.4 Add `finally` block that calls `setLoading(false)`
  - **Requirement refs:** 2.4, 2.5, 2.6, 2.7, 2.8

- [x] 4. Add loading state UI
  - [x] 4.1 Add an early return before the main JSX: when `loading === true`, render a centered spinner with text "Loading championships..." inside a `div` with `p-6 ml-[250px] bg-gray-50 min-h-screen`
  - **Requirement refs:** 3.1, 3.2, 3.3

- [x] 5. Add error state UI
  - [x] 5.1 Add an early return: when `error !== null`, render an error card with the error message and a "Retry" button inside the same layout wrapper
  - [x] 5.2 Wire the "Retry" button to re-trigger the fetch (use a state-based trigger or extract `fetchChampionships` outside `useEffect`)
  - **Requirement refs:** 4.1, 4.2, 4.3, 4.4

- [x] 6. Update table rendering to use fetched data
  - [x] 6.1 Replace `championships.map((champ, index) => ...)` body to use API field names: `champ.championship_id` as key, `champ.championship_name` for name, `champ.start_date` for start date, `champ.end_date` for end date
  - [x] 6.2 Update sponsorship badge logic: check `champ.sponsorship_status === 'Booked'` instead of `champ.sponsorshipBooked`
  - [x] 6.3 Update "Book Me as Sponsor" button condition: show button when `champ.sponsorship_status !== 'Booked'`
  - [x] 6.4 Update `handleSponsorshipBooking` to find championship by `championship_id` and pass the correct object to `setSelectedChampionship`
  - **Requirement refs:** 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7

- [x] 7. Update summary cards to use fetched data
  - [x] 7.1 Update "Total Championships" card to use `championships.length`
  - [x] 7.2 Update "Booked Sponsorships" card to filter by `c.sponsorship_status === 'Booked'`
  - [x] 7.3 Update "Available Sponsorships" card to filter by `c.sponsorship_status !== 'Booked'`
  - **Requirement refs:** 6.1, 6.2, 6.3

- [x] 8. Update SponsorshipBookingPage prop usage
  - [x] 8.1 Update `SponsorshipBookingPage` to read `championship.championship_name`, `championship.start_date`, and `championship.end_date` instead of the old field names (`championship.name`, `championship.startDate`, `championship.endDate`)
  - **Requirement refs:** 7.3, 7.4

- [x] 9. Verify UI design is preserved
  - [x] 9.1 Confirm all Tailwind class names on table, headers, rows, badges, and buttons are unchanged
  - [x] 9.2 Confirm the 8-column table structure is intact
  - [x] 9.3 Manual smoke test: start backend, load page, verify data renders correctly with no console errors
  - **Requirement refs:** 7.1, 7.2
