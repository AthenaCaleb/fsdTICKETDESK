import ApiError from './ApiError.js';

/**
 * Enforced ticket workflow:
 *
 *   Open -> Assigned -> InProgress -> Resolved -> Closed
 *                                      Closed -> Reopened -> Assigned
 *
 * This is intentionally NOT free-form CRUD on the `status` field. Every
 * transition is validated here and nowhere else, so the rules can never be
 * bypassed by calling the model directly from a different code path.
 *
 * Role rules layered on top of the graph:
 *   - InProgress -> Resolved: Agent or Admin only
 *   - Resolved -> Closed: Admin only
 *   - Closed -> Reopened: any role that can view the ticket (Requester who
 *     owns it, assigned Agent, or Admin) - enforced by the caller via the
 *     permission matrix, not here
 *   - All other legal transitions: Agent (if assigned to them) or Admin,
 *     matching the "change status" row of the permission matrix
 */

export const STATUSES = ['Open', 'Assigned', 'InProgress', 'Resolved', 'Closed', 'Reopened'];

// Adjacency list of legal transitions.
//
// TODO(STUDENT): Only the first two edges of the workflow are wired up
// (Open -> Assigned -> InProgress). Add the remaining edges:
//   InProgress -> Resolved
//   Resolved   -> Closed
//   Closed     -> Reopened
//   Reopened   -> Assigned
// Pattern to follow: `Open: ['Assigned']` and `Assigned: ['InProgress']`
// below are already correct - each key is a status, each value is the
// array of statuses it's legal to move to *from* that status. A status
// with no legal next step (there isn't one yet, but keep this in mind)
// would just be an empty array, not a missing key.
// Test it: PATCH a ticket's status through the full chain
// Open -> Assigned -> InProgress -> Resolved -> Closed -> Reopened ->
// Assigned. Until you add an edge, attempting that step returns 400
// ("Illegal status transition") instead of succeeding.
export const TRANSITIONS = {
  Open: ['Assigned'],
  Assigned: ['InProgress'],
  InProgress: ['Resolved'],
  Resolved: ['Closed'],
  Closed: ['Reopened'],
  Reopened: ['Assigned'],
};

// Transitions that are restricted to a subset of roles beyond the base
// "assigned agent or admin" rule enforced by the caller.
//
// TODO(STUDENT): Add the two role-restricted edges once you've wired them
// into TRANSITIONS above:
//   'InProgress->Resolved': only Agent or Admin may trigger this
//   'Resolved->Closed': only Admin may trigger this
// Pattern to follow: each key is `${fromStatus}->${toStatus}` (see how
// `assertTransition` below builds and looks up `restrictionKey`); each
// value is the array of roles allowed to make that specific move. A
// transition with no entry here has no extra role restriction beyond the
// general "assigned Agent or Admin" rule already enforced by
// utils/ticketPermissions.js's canChangeStatus().
// Test it: as an Agent assigned to an InProgress ticket, try moving it
// straight to Closed once Resolved->Closed exists in TRANSITIONS above -
// should 403 (Admin-only), not succeed.
const ROLE_RESTRICTED_TRANSITIONS = {
  'InProgress->Resolved': ['Agent', 'Admin'],
  'Resolved->Closed': ['Admin'],
};

export function isValidStatus(status) {
  return STATUSES.includes(status);
}

/**
 * Validates whether `from` -> `to` is legal for `role`.
 * Throws ApiError(400) on any illegal transition - callers must never let
 * an invalid transition reach the database, and must never surface it as a
 * raw 500.
 */
export function assertTransition(from, to, role) {
  if (!isValidStatus(from) || !isValidStatus(to)) {
    throw ApiError.badRequest(`Unknown ticket status: ${!isValidStatus(from) ? from : to}`);
  }

  const allowedTargets = TRANSITIONS[from] || [];
  if (!allowedTargets.includes(to)) {
    throw ApiError.badRequest(
      `Illegal status transition: cannot move from "${from}" to "${to}"`,
      { from, to, allowedTargets }
    );
  }

  const restrictionKey = `${from}->${to}`;
  const allowedRoles = ROLE_RESTRICTED_TRANSITIONS[restrictionKey];
  if (allowedRoles && !allowedRoles.includes(role)) {
    throw ApiError.forbidden(
      `Role "${role}" is not permitted to move a ticket from "${from}" to "${to}"`
    );
  }

  return true;
}

export function getAllowedTransitions(from) {
  return TRANSITIONS[from] || [];
}
