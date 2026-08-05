import { useTicketContext } from '../context/TicketContext';

export default function Pagination() {
  const { pagination, page, setPage } = useTicketContext();
  const { pages, total } = pagination;

  if (total === 0) return null;

  // TODO(STUDENT): Wire up the Previous/Next buttons below.
  // Build: each button should call `setPage(...)` (already destructured
  // above from useTicketContext()) with the adjacent page number - and
  // stay `disabled` at the boundaries (already correctly wired via the
  // `disabled={page <= 1}` / `disabled={page >= pages}` props below, so
  // you only need to fill in the two onClick handlers).
  // Pattern to follow: TicketContext.jsx's `setFilters()` shows the
  // general shape of "call a context setter with a new value" - `setPage`
  // is simpler, it just takes the new page number directly (see how
  // FilterBar.jsx's <select> onChange calls `setFilters({...})` for the
  // general "call the context setter on an event" idea).
  // Test it: with more than one page of tickets, clicking Next/Previous
  // should change which tickets are shown. Right now clicking either
  // button does nothing.
  return (
    <div className="pagination">
      <button type="button" disabled={page <= 1}>
        Previous
      </button>
      <span>
        Page {page} of {Math.max(pages, 1)} &middot; {total} ticket{total === 1 ? '' : 's'}
      </span>
      <button type="button" disabled={page >= pages}>
        Next
      </button>
    </div>
  );
}
