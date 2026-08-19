/**
 * Builds the pieces of a GET /api/tickets query from the request's parsed
 * query params. Split out of ticketService.listTickets() into its own
 * module so filtering, sorting, and pagination can each be reasoned about
 * - and, in this student build, implemented - independently of each other.
 */

/**
 * Base filter: role-scoping (Requesters only ever see their own tickets)
 * plus an optional exact-match status filter. Already fully built - this
 * is the pattern to follow for applySearchFilter() below: read a value off
 * the options object, and if it's present, add a condition to `query`.
 */
export function buildBaseFilter(user, { status } = {}) {
  const query = {};

  if (user.role === 'Requester') {
    query.createdBy = user.id;
  }

  if (status) {
    query.status = status;
  }

  return query;
}

export function applySearchFilter(query, search) {
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: 'i' } },
      { description: { $regex: search, $options: 'i' } },
    ];
  }
  return query;
}

export function resolveSort(sort) {
  return sort || '-createdAt';
}

export function resolvePagination({ page, limit } = {}) {
  const safePage = Math.max(1, parseInt(page, 10) || 1);
  const safeLimit = Math.max(1, parseInt(limit, 10) || 10);
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
}
