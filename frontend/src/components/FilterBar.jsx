import { useEffect, useState } from 'react';
import { useTicketContext } from '../context/TicketContext';
import useDebounce from '../hooks/useDebounce';

const STATUSES = ['Open', 'Assigned', 'InProgress', 'Resolved', 'Closed', 'Reopened'];

export default function FilterBar() {
  const { filters, setFilters } = useTicketContext();
  const [searchInput, setSearchInput] = useState(filters.search);
  const debouncedSearch = useDebounce(searchInput, 400);

  useEffect(() => {
    if (debouncedSearch !== filters.search) {
      setFilters({ search: debouncedSearch });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  return (
    <div className="filter-bar">
      <input
        type="text"
        placeholder="Search tickets..."
        value={searchInput}
        onChange={(e) => setSearchInput(e.target.value)}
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
