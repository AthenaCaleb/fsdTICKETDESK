import mongoose from 'mongoose';

// Persisted store behind the real-time layer (sockets/chatSocket.js).
// Socket.io only handles the live push - every message is first written
// here via the REST-backed persistence path so chat history survives a
// page refresh (GET /api/tickets/:id/chat reads straight from this
// collection, independent of any live socket connection).
const chatMessageSchema = new mongoose.Schema(
  {
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    message: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

chatMessageSchema.index({ ticket: 1, createdAt: 1 });

export default mongoose.model('ChatMessage', chatMessageSchema);
