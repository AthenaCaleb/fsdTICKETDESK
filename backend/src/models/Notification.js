import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['ticket_assigned', 'status_changed', 'new_comment', 'new_chat_message'],
      required: true,
    },
    ticket: { type: mongoose.Schema.Types.ObjectId, ref: 'Ticket', required: true },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// Notification bell reads: "my notifications, unread-first, newest-first".
notificationSchema.index({ recipient: 1, read: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
