import mongoose from 'mongoose';

// Business-level audit trail exposed to end users inside the product
// (ticket detail "activity" panel). This is intentionally separate from the
// Winston/Morgan operational logs in utils/logger.js and middlewares/httpLogger.js:
// those are technical logs for engineers/ops, this collection is a
// domain-facing history of "what happened to this ticket".
const activityLogSchema = new mongoose.Schema(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true },
    action: {
      type: String,
      required: true,
      enum: [
        'ticket_created',
        'status_changed',
        'assigned',
        'commented',
        'attachment_added',
        'chat_message_sent',
      ],
    },
    performedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    metadata: { type: mongoose.Schema.Types.Mixed, default: {} },
    timestamp: { type: Date, default: Date.now },
  },
  { timestamps: false }
);

activityLogSchema.index({ ticket: 1, timestamp: 1 });

export default mongoose.model('ActivityLog', activityLogSchema);
