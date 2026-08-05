import { useTicketContext } from '../context/TicketContext';

export default function Pagination() {
  const { pagination, page, setPage } = useTicketContext();
  const { pages, total } = pagination;

  if (total === 0) return null;

  return (
    <div className="pagination">
      <button type="button" disabled={page <= 1} onClick={() => setPage(page - 1)}>
        Previous
      </button>
      <span>
        Page {page} of {Math.max(pages, 1)} &middot; {total} ticket{total === 1 ? '' : 's'}
      </span>
      <button type="button" disabled={page >= pages} onClick={() => setPage(page + 1)}>
        Next
      </button>
    </div>
  );
}
