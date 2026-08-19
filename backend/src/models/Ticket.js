import mongoose from 'mongoose';
import { STATUSES } from '../utils/ticketStateMachine.js';

const attachmentSchema = new mongoose.Schema(
  {
    filename: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    size: { type: Number, required: true },
    uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const ticketSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    status: { type: String, enum: STATUSES, default: 'Open' },
    priority: { type: String, enum: ['Low', 'Medium', 'High'], default: 'Medium' },
    category: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', required: true },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    attachments: { type: [attachmentSchema], default: [] },
  },
  { timestamps: true }
);

// Compound index on { assignedTo: 1, status: 1 }
// Justification:
// 1. Selectivity: assignedTo (specific agent ID) is highly selective compared to status (which has only 6 distinct values).
//    According to MongoDB indexing best practices, placing more selective fields first in the compound index optimizes index performance.
// 2. Prefix usability: An index on { assignedTo: 1, status: 1 } can be used by MongoDB to satisfy queries filtering on assignedTo only
//    (e.g., retrieving an agent's entire queue regardless of status), which is a common query shape.
// 3. Efficiency: A single compound index is more efficient than separate single-field indexes, preventing the need for index intersection.
ticketSchema.index({ assignedTo: 1, status: 1 });

// Requesters querying "my tickets" hit this single-field index.
ticketSchema.index({ createdBy: 1 });

export default mongoose.model('Ticket', ticketSchema);
