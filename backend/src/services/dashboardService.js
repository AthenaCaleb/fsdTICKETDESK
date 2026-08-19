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

  const [statusBreakdown, priorityBreakdown, totalCount, unassignedCount] = await Promise.all([
    Ticket.aggregate([
      { $match: matchStage },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Ticket.aggregate([
      { $match: matchStage },
      { $group: { _id: '$priority', count: { $sum: 1 } } },
    ]),
    Ticket.countDocuments(matchStage),
    Ticket.countDocuments({ ...matchStage, assignedTo: null, status: { $ne: 'Closed' } }),
  ]);

  const toMap = (rows) => rows.reduce((acc, row) => ({ ...acc, [row._id]: row.count }), {});

  return {
    totalTickets: totalCount,
    unassignedOpenTickets: unassignedCount,
    byStatus: toMap(statusBreakdown),
    byPriority: toMap(priorityBreakdown),
  };
}
