import { useEffect, useState } from 'react';
import { useTicketContext } from '../context/TicketContext';
import useDebounce from '../hooks/useDebounce';

const STATUSES = ['Open', 'Assigned', 'InProgress', 'Resolved', 'Closed', 'Reopened'];

export default function FilterBar() {
  const { filters, setFilters } = useTicketContext();

  // TODO(STUDENT): Wire up the search box's local state.
  // Build:
  //   1. `useState` to hold the raw text as the user types it (seed it
  //      from `filters.search` so it's not blank if a search is already
  //      active).
  //   2. Feed that state through the existing `useDebounce` hook (already
  //      imported above) with a ~400ms delay.
  //   3. A `useEffect` that calls `setFilters({ search: <debounced value> })`
  //      whenever the debounced value changes (and differs from the
  //      current `filters.search`, to avoid an extra redundant fetch).
  // Pattern to follow: this is the exact shape hooks/useDebounce.js's own
  // header comment describes, and the `status`/`sort` <select> elements
  // below already show the "call setFilters on change" half of it - you
  // just need the extra debounce layer in between for a *text* input,
  // since you don't want to re-fetch on every keystroke the way the
  // dropdowns can safely re-fetch on every change.
  // Test it: typing in the search box should filter the ticket list
  // ~400ms after you stop typing. Right now the box does nothing at all.

  return (
    <div className="filter-bar">
      <input
        type="text"
        placeholder="Search tickets..."
        className="filter-search"
      />

      <select
        value={filters.status}
        onChange={(e) => setFilters({ status: e.target.value })}
        className="filter-select"
      >
        <option value="">All statuses</option>
        {STATUSES.map((status) => (
          <option key={status} value={status}>
            {status}
          </option>
        ))}
      </select>

      <select
        value={filters.sort}
        onChange={(e) => setFilters({ sort: e.target.value })}
        className="filter-select"
      >
        <option value="-createdAt">Newest first</option>
        <option value="createdAt">Oldest first</option>
        <option value="-priority">Priority (high first)</option>
      </select>
    </div>
  );
}
