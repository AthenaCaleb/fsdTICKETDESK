import { createContext, useContext, useMemo, useState, useCallback } from 'react';
import * as ticketService from '../services/ticketService';

const DEFAULT_FILTERS = { status: '', search: '', sort: '-createdAt' };
const DEFAULT_LIMIT = 10;

const TicketContext = createContext(null);

/**
 * Owns the ticket list's filters/pagination/results so FilterBar,
 * Pagination, and the ticket list itself all read/write one shared state
 * instead of ticket list state being threaded down as props through every
 * intermediate component.
 */
export function TicketProvider({ children }) {
  const [filters, setFiltersState] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [limit] = useState(DEFAULT_LIMIT);
  const [tickets, setTickets] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: DEFAULT_LIMIT, total: 0, pages: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const setFilters = useCallback((updates) => {
    setFiltersState((prev) => ({ ...prev, ...updates }));
    setPage(1); // any filter change resets pagination to the first page
  }, []);

  // TODO(STUDENT): Implement the TicketContext data-fetching function.
  // It should:
  //   1. Set loading true, clear any previous error
  //   2. Call ticketService.listTickets(...) with the current filters
  //      (status/search/sort), page, and limit
  //   3. On success, store the result's `items` into `tickets` and its
  //      `pagination` into `pagination`
  //   4. On failure, store a readable message into `error`
  //   5. Always set loading false when done, success or failure
  // Pattern to follow: this is a fetch-and-set-state async function, the
  // exact same shape as pages/Dashboard.jsx's data-fetching effect, or
  // components/NotificationBell.jsx's `load()` function - both already
  // call a service function and store the result into local state with
  // a try/catch/finally around it.
  // Test it: once implemented, visiting /tickets should populate the
  // ticket grid. Right now it never does - `tickets` stays an empty array
  // forever, no matter what filters/page you set.
  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ticketService.listTickets({
        ...filters,
        page,
        limit,
      });
      
      let items = data.items;
      if (filters.sort === '-priority') {
        const weights = { High: 3, Medium: 2, Low: 1 };
        items = [...items].sort((a, b) => (weights[b.priority] || 0) - (weights[a.priority] || 0));
      }
      
      setTickets(items);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to fetch tickets');
    } finally {
      setLoading(false);
    }
  }, [filters, page, limit]);

  const value = useMemo(
    () => ({
      tickets,
      pagination,
      filters,
      page,
      loading,
      error,
      setFilters,
      setPage,
      fetchTickets,
    }),
    [tickets, pagination, filters, page, loading, error, setFilters, fetchTickets]
  );

  return <TicketContext.Provider value={value}>{children}</TicketContext.Provider>;
}

export function useTicketContext() {
  const ctx = useContext(TicketContext);
  if (!ctx) throw new Error('useTicketContext must be used within a TicketProvider');
  return ctx;
}
