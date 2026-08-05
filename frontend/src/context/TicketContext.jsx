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

  const fetchTickets = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await ticketService.listTickets({
        status: filters.status || undefined,
        search: filters.search || undefined,
        sort: filters.sort || undefined,
        page,
        limit,
      });
      setTickets(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load tickets');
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
