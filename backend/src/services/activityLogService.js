import ActivityLog from '../models/ActivityLog.js';

/**
 * Writes a business-level audit trail entry. Distinct from Winston
 * (utils/logger.js), which handles technical/operational logs - this is
 * shown to end users in the ticket detail "activity" panel.
 */
export async function record(ticketId, action, performedById, metadata = {}) {
  return ActivityLog.create({
    ticket: ticketId,
    action,
    performedBy: performedById,
    metadata,
  });
}

export async function listForTicket(ticketId) {
  return ActivityLog.find({ ticket: ticketId })
    .sort({ timestamp: 1 })
    .populate('performedBy', 'name email role');
}
