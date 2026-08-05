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

  // Refetches whenever filters or the current page change - the only two
  // things that determine what this page shows.
  useEffect(() => {
    fetchTickets();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters, page]);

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
      {!loading && tickets.length === 0 && <p>No tickets found.</p>}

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
