import { useEffect, useState } from 'react';
import { useTicketContext } from '../context/TicketContext';
import { useAuth } from '../context/AuthContext';
import FilterBar from '../components/FilterBar';
import Pagination from '../components/Pagination';
import TicketCard from '../components/TicketCard';
import CreateTicketModal from '../components/CreateTicketModal';

export default function TicketList() {
  const { tickets, loading, error, filters, page, fetchTickets } = useTicketContext();
  const { user } = useAuth();
  const [createOpen, setCreateOpen] = useState(false);

  // TODO(STUDENT): Fetch tickets on mount, and refetch whenever `filters`
  // or `page` change - those are the only two things that determine what
  // this page should show.
  // Pattern to follow: a `useEffect` that calls `fetchTickets()` with a
  // dependency array of `[filters, page]` - see pages/TicketDetail.jsx's
  // `useEffect(() => { loadAll(); }, [loadAll])` for the same
  // "one effect, one job, dependency array drives when it re-runs" shape.
  // Test it: visiting /tickets should populate the grid once
  // TicketContext's fetchTickets() itself is also implemented (item 1).
  // Changing the status filter or clicking Next/Previous should reload
  // the list. Right now none of that happens - the page never fetches.

  const canCreate = user?.role === 'Requester' || user?.role === 'Admin';

  return (
    <div className="ticket-list-page">
      <div className="page-header">
        <h1>Tickets</h1>
        {canCreate && (
          <button type="button" onClick={() => setCreateOpen(true)}>
            + New Ticket
          </button>
        )}
      </div>

      <FilterBar />

      {loading && <p>Loading tickets...</p>}
      {error && <p className="form-error">{error}</p>}
      {/*
        TODO(STUDENT): Add an empty-state message here, tied to the real
        fetched data - something like "No tickets found." shown only when
        loading has finished AND `tickets` is actually empty (so it
        doesn't flash before the real data has loaded, and doesn't show
        while a genuine empty result is still loading).
        Pattern to follow: the `{loading && ...}` and `{error && ...}` lines
        immediately above are the exact "conditionally render based on
        state" shape - this is a third condition in the same style,
        checking `!loading && tickets.length === 0`.
        Test it: filter to a status with zero matching tickets (or search
        for nonsense) - you should see a clear "no results" message
        instead of just a blank grid.
      */}

      <div className="ticket-grid">
        {tickets.map((ticket) => (
          <TicketCard key={ticket._id} ticket={ticket} />
        ))}
      </div>

      <Pagination />

      <CreateTicketModal
        isOpen={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => fetchTickets()}
      />
    </div>
  );
}
