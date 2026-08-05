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

// Ticket lists are almost always filtered by status and, for agents, scoped
// to "my assigned tickets" - this compound index serves that query pattern
// directly instead of relying on a collection scan + in-memory filter.
ticketSchema.index({ status: 1, assignedTo: 1 });
// Requesters querying "my tickets" hit this single-field index.
ticketSchema.index({ createdBy: 1 });

export default mongoose.model('Ticket', ticketSchema);
