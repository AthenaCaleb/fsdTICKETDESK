import mongoose from 'mongoose';
import Ticket from '../models/Ticket.js';

/**
 * Aggregation-backed dashboard summary, scoped by role the same way ticket
 * listing is: Requesters only see aggregates over their own tickets.
 */
export async function getSummary(user) {
  const matchStage = {};
  if (user.role === 'Requester') {
    matchStage.createdBy = new mongoose.Types.ObjectId(user.id);
  }

  // TODO(STUDENT): Write the second aggregation stage: a count-by-priority
  // breakdown (Low/Medium/High), the same shape as the status breakdown
  // built below.
  // Pattern to follow: the statusBreakdown aggregation immediately below
  // is the exact template - $match the same matchStage, then $group by
  // the field you care about with { count: { $sum: 1 } }. Swap
  // `'$status'` for `'$priority'`.
  // Why this matters: aggregating in the database ($group) means Mongo
  // hands back a handful of summed rows; the "obvious" alternative -
  // Ticket.find(matchStage) then counting in a JS loop - pulls every
  // matching document across the network just to throw away everything
  // except one field, which is exactly what $group avoids.
  // Test it: GET /api/dashboard/summary should include a `byPriority`
  // object like { Low: 2, Medium: 5, High: 1 } reflecting the real ticket
  // counts, instead of the empty placeholder below.
  const [statusBreakdown, totalCount, unassignedCount] = await Promise.all([
    Ticket.aggregate([
      { $match: matchStage },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Ticket.countDocuments(matchStage),
    Ticket.countDocuments({ ...matchStage, assignedTo: null, status: { $ne: 'Closed' } }),
  ]);

  const toMap = (rows) => rows.reduce((acc, row) => ({ ...acc, [row._id]: row.count }), {});

  return {
    totalTickets: totalCount,
    unassignedOpenTickets: unassignedCount,
    byStatus: toMap(statusBreakdown),
    byPriority: {},
  };
}
