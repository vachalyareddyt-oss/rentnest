import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema(
  {
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
      index: true,
    },
    tenant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    lastMessage: { type: String, default: '' },
    lastMessageAt: { type: Date, default: Date.now, index: true },
    lastSender: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    unreadTenant: { type: Number, default: 0 },
    unreadOwner: { type: Number, default: 0 },
  },
  { timestamps: true }
);

conversationSchema.index({ property: 1, tenant: 1, owner: 1 }, { unique: true });

export const Conversation = mongoose.model('Conversation', conversationSchema);
