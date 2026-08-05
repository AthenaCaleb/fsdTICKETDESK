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

/**
 * TODO(STUDENT): Implement the search-filter logic (item 14).
 * When `search` is present, it should widen `query` with a case-insensitive
 * match against EITHER the ticket's title OR its description.
 * Pattern to follow: buildBaseFilter() above shows the shape - check if
 * the value is present, and if so, add to `query`. For an OR-across-fields
 * text search in Mongo, you build `query.$or = [ {field1: matcher}, {field2:
 * matcher} ]`; a case-insensitive partial match uses
 * `{ $regex: search, $options: 'i' }` as the matcher.
 * Test it: GET /api/tickets?search=vpn should only return tickets whose
 * title or description contains "vpn" (any case). Right now `search` is
 * accepted but silently ignored - every ticket is still returned.
 */
export function applySearchFilter(query, search) {
  return query;
}

/**
 * TODO(STUDENT): Implement the sort logic (item 15).
 * `sort` arrives as a Mongoose-compatible sort string, e.g. '-createdAt'
 * (newest first) or 'priority' (ascending) or '-priority' (descending).
 * Pattern to follow: Mongoose's own `.query.sort()` already accepts a
 * string in exactly this shape directly - this function's job is just to
 * decide what to fall back to when `sort` wasn't provided at all, the same
 * way `resolvePagination()` below needs to decide sensible defaults for
 * missing page/limit.
 * Test it: GET /api/tickets?sort=-priority should return High-priority
 * tickets first. GET /api/tickets?sort=createdAt should return the oldest
 * ticket first. Right now every request is sorted newest-first regardless
 * of what `sort` was requested.
 */
export function resolveSort(sort) {
  return '-createdAt';
}

/**
 * TODO(STUDENT): Implement the pagination (skip/limit) logic (item 16).
 * Given the requested `page` (1-indexed) and `limit` (page size), return
 * the resolved { page, limit, skip } - `skip` is what actually gets passed
 * to Mongoose's `.skip()`.
 * Pattern to follow: the math is `skip = (page - 1) * limit`. Look at how
 * services/notificationService.js's listForUser() computes and returns
 * its own `{ page, limit, total, pages }` pagination object for the
 * overall shape this feeds into (that one already works - this is the
 * missing half of the same idea for tickets).
 * Test it: with more than 10 tickets in the database, GET
 * /api/tickets?page=2&limit=5 should return tickets 6-10 (by the current
 * sort order), not the same first page every time.
 */
export function resolvePagination({ page, limit } = {}) {
  const safePage = 1;
  const safeLimit = 10;
  return { page: safePage, limit: safeLimit, skip: (safePage - 1) * safeLimit };
}
