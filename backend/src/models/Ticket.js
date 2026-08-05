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

// TODO(STUDENT): Design and add a compound index for this access pattern:
//
//   "An Agent viewing their queue almost always filters tickets by BOTH
//    status and assignedTo together (e.g. services/ticketService.js's
//    listTickets() building { status, assignedTo: user.id } as one query)."
//
// Decide which field(s) to index and in what order, and justify it in a
// comment above your index line - don't just copy a field list without
// reasoning through it. Questions worth answering for yourself first:
//   - Which field is more selective (narrows the result set more) - status
//     (six possible values) or assignedTo (one specific agent)?
//   - Mongo compound indexes are usable left-to-right - does that change
//     which field you'd put first?
//   - Would two separate single-field indexes on `status` and
//     `assignedTo` serve this same query as well as one compound index?
//     Why or why not?
// Pattern to follow: for syntax only, not the answer itself - the
// single-field index on the next line, `ticketSchema.index({ createdBy: 1
// })`, shows the `ticketSchema.index({...})` call shape - a compound
// version just lists more than one field in that object.
// Test it: there's no automated test for index selection, but you can
// confirm your index exists via `db.tickets.getIndexes()` in mongosh, and
// (optionally) confirm it's actually used by running
// `Ticket.find({status:'Open', assignedTo: someId}).explain('executionStats')`
// and checking the winning plan's stage is IXSCAN on your new index, not
// a COLLSCAN.

// Requesters querying "my tickets" hit this single-field index.
ticketSchema.index({ createdBy: 1 });

export default mongoose.model('Ticket', ticketSchema);
