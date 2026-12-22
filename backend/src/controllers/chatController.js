import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { Property } from '../models/Property.js';
import { createNotification } from '../services/notificationService.js';

let socketIO = null;
export function setChatIO(io) {
  socketIO = io;
}

export async function getConversations(req, res, next) {
  try {
    const userId = req.user._id;
    const conversations = await Conversation.find({
      $or: [{ tenant: userId }, { owner: userId }],
    })
      .sort({ lastMessageAt: -1 })
      .populate('property', 'title propertyCode city locality images rentAmount salePrice listingType')
      .populate('tenant', 'fullName email role avatar')
      .populate('owner', 'fullName email role avatar');

    return res.json({ conversations });
  } catch (err) {
    next(err);
  }
}

export async function startOrGetConversation(req, res, next) {
  try {
    const { propertyId, tenantId } = req.body || {};
    if (!propertyId) {
      return res.status(400).json({ message: 'propertyId is required.' });
    }

    const property = await Property.findById(propertyId);
    if (!property) {
      return res.status(404).json({ message: 'Property not found.' });
    }

    let resolvedTenantId;
    let resolvedOwnerId = property.owner;

    if (req.user.role === 'owner' && property.owner.toString() === req.user._id.toString()) {
      if (!tenantId) {
        return res.status(400).json({ message: 'tenantId is required for owner-initiated chat.' });
      }
      resolvedTenantId = tenantId;
    } else {
      if (property.owner.toString() === req.user._id.toString()) {
        return res.status(400).json({ message: 'You cannot start a conversation with yourself.' });
      }
      resolvedTenantId = req.user._id;
    }

    let conversation = await Conversation.findOne({
      property: property._id,
      tenant: resolvedTenantId,
      owner: resolvedOwnerId,
    })
      .populate('property', 'title propertyCode city locality images rentAmount salePrice listingType')
      .populate('tenant', 'fullName email role avatar')
      .populate('owner', 'fullName email role avatar');

    if (!conversation) {
      conversation = await Conversation.create({
        property: property._id,
        tenant: resolvedTenantId,
        owner: resolvedOwnerId,
      });
      conversation = await Conversation.findById(conversation._id)
        .populate('property', 'title propertyCode city locality images rentAmount salePrice listingType')
        .populate('tenant', 'fullName email role avatar')
        .populate('owner', 'fullName email role avatar');
    }

    return res.json({ conversation });
  } catch (err) {
    next(err);
  }
}

export async function getMessages(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found.' });

    const uid = req.user._id.toString();
    const isParticipant =
      conversation.tenant.toString() === uid || conversation.owner.toString() === uid;
    if (!isParticipant) {
      return res.status(403).json({ message: 'Not authorized to view this conversation.' });
    }

    const messages = await Message.find({ conversation: conversation._id })
      .sort({ createdAt: 1 })
      .populate('sender', 'fullName role');

    return res.json({ messages });
  } catch (err) {
    next(err);
  }
}

export async function sendMessageREST(req, res, next) {
  try {
    const { text } = req.body || {};
    if (!text || !String(text).trim()) {
      return res.status(400).json({ message: 'Message text cannot be empty.' });
    }

    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found.' });

    const uid = req.user._id.toString();
    const isTenant = conversation.tenant.toString() === uid;
    const isOwner = conversation.owner.toString() === uid;
    if (!isTenant && !isOwner) {
      return res.status(403).json({ message: 'Not authorized to send messages in this conversation.' });
    }

    const recipient = isTenant ? conversation.owner : conversation.tenant;
    const cleanText = String(text).trim();

    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      recipient,
      text: cleanText,
    });

    conversation.lastMessage = cleanText.slice(0, 140);
    conversation.lastMessageAt = message.createdAt;
    conversation.lastSender = req.user._id;
    if (isTenant) {
      conversation.unreadOwner += 1;
    } else {
      conversation.unreadTenant += 1;
    }
    await conversation.save();

    const populated = await Message.findById(message._id).populate('sender', 'fullName role');

    if (socketIO) {
      socketIO.to(`conv:${conversation._id.toString()}`).emit('new_message', {
        conversationId: conversation._id.toString(),
        message: populated,
      });
      socketIO.to(`user:${recipient.toString()}`).emit('conversation_updated', {
        conversationId: conversation._id.toString(),
        lastMessage: conversation.lastMessage,
        lastMessageAt: conversation.lastMessageAt,
        unreadTenant: conversation.unreadTenant,
        unreadOwner: conversation.unreadOwner,
      });
    }

    await createNotification({
      userId: recipient,
      type: 'message',
      title: `New message from ${req.user.fullName}`,
      message: cleanText.slice(0, 90),
      link: isTenant ? '/dashboard/owner?tab=messages' : '/dashboard/tenant?tab=messages',
    });

    return res.status(201).json({ message: populated });
  } catch (err) {
    next(err);
  }
}

export async function markConversationRead(req, res, next) {
  try {
    const conversation = await Conversation.findById(req.params.id);
    if (!conversation) return res.status(404).json({ message: 'Conversation not found.' });

    const uid = req.user._id.toString();
    const isTenant = conversation.tenant.toString() === uid;
    const isOwner = conversation.owner.toString() === uid;
    if (!isTenant && !isOwner) {
      return res.status(403).json({ message: 'Not authorized.' });
    }

    const now = new Date();
    await Message.updateMany(
      { conversation: conversation._id, recipient: req.user._id, readAt: null },
      { $set: { readAt: now } }
    );

    if (isTenant) conversation.unreadTenant = 0;
    else conversation.unreadOwner = 0;
    await conversation.save();

    if (socketIO) {
      socketIO.to(`conv:${conversation._id.toString()}`).emit('messages_read', {
        conversationId: conversation._id.toString(),
        readerId: uid,
        readAt: now,
      });
    }

    return res.json({ message: 'Conversation marked as read.' });
  } catch (err) {
    next(err);
  }
}
