import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Conversation } from '../models/Conversation.js';
import { Message } from '../models/Message.js';
import { createNotification, setNotificationIO } from '../services/notificationService.js';
import { setChatIO } from '../controllers/chatController.js';

export function initializeSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => {
        if (!origin) return callback(null, true);
        const normalized = origin.replace(/\/+$/, '');
        if (env.allowedOrigins.includes(normalized) || normalized.endsWith('.vercel.app')) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      methods: ['GET', 'POST'],
      credentials: true,
    },
  });

  setNotificationIO(io);
  setChatIO(io);

  io.use(async (socket, next) => {
    try {
      const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace('Bearer ', '').trim();
      if (!token) return next(new Error('Authentication required'));

      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.id).select('fullName email role isActive');
      if (!user || !user.isActive) return next(new Error('Unauthorized user'));

      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const uid = socket.user._id.toString();
    socket.join(`user:${uid}`);

    socket.on('join_conversation', async ({ conversationId }, callback) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv) {
          return callback?.({ ok: false, error: 'Conversation not found' });
        }
        const allowed = conv.tenant.toString() === uid || conv.owner.toString() === uid;
        if (!allowed) {
          return callback?.({ ok: false, error: 'Not authorized to join this conversation' });
        }
        socket.join(`conv:${conversationId}`);
        return callback?.({ ok: true });
      } catch {
        return callback?.({ ok: false, error: 'Failed to join conversation' });
      }
    });

    socket.on('leave_conversation', ({ conversationId }) => {
      if (conversationId) socket.leave(`conv:${conversationId}`);
    });

    socket.on('typing', ({ conversationId }) => {
      if (conversationId) {
        socket.to(`conv:${conversationId}`).emit('typing', {
          conversationId,
          userId: uid,
          fullName: socket.user.fullName,
        });
      }
    });

    socket.on('stop_typing', ({ conversationId }) => {
      if (conversationId) {
        socket.to(`conv:${conversationId}`).emit('stop_typing', {
          conversationId,
          userId: uid,
        });
      }
    });

    socket.on('send_message', async ({ conversationId, text }, callback) => {
      try {
        const cleanText = String(text || '').trim();
        if (!cleanText) return callback?.({ ok: false, error: 'Message cannot be empty' });

        const conv = await Conversation.findById(conversationId);
        if (!conv) return callback?.({ ok: false, error: 'Conversation not found' });

        const isTenant = conv.tenant.toString() === uid;
        const isOwner = conv.owner.toString() === uid;
        if (!isTenant && !isOwner) {
          return callback?.({ ok: false, error: 'Not authorized' });
        }

        const recipient = isTenant ? conv.owner : conv.tenant;
        const msg = await Message.create({
          conversation: conv._id,
          sender: socket.user._id,
          recipient,
          text: cleanText,
        });

        conv.lastMessage = cleanText.slice(0, 140);
        conv.lastMessageAt = msg.createdAt;
        conv.lastSender = socket.user._id;
        if (isTenant) conv.unreadOwner += 1;
        else conv.unreadTenant += 1;
        await conv.save();

        const populated = await Message.findById(msg._id).populate('sender', 'fullName role');

        io.to(`conv:${conversationId}`).emit('new_message', {
          conversationId,
          message: populated,
        });

        io.to(`user:${recipient.toString()}`).emit('conversation_updated', {
          conversationId,
          lastMessage: conv.lastMessage,
          lastMessageAt: conv.lastMessageAt,
          unreadTenant: conv.unreadTenant,
          unreadOwner: conv.unreadOwner,
        });

        io.to(`user:${uid}`).emit('conversation_updated', {
          conversationId,
          lastMessage: conv.lastMessage,
          lastMessageAt: conv.lastMessageAt,
          unreadTenant: conv.unreadTenant,
          unreadOwner: conv.unreadOwner,
        });

        await createNotification({
          userId: recipient,
          type: 'message',
          title: `New message from ${socket.user.fullName}`,
          message: cleanText.slice(0, 90),
          link: isTenant ? '/dashboard/owner?tab=messages' : '/dashboard/tenant?tab=messages',
        });

        return callback?.({ ok: true, message: populated });
      } catch (err) {
        return callback?.({ ok: false, error: err.message });
      }
    });

    socket.on('mark_read', async ({ conversationId }) => {
      try {
        const conv = await Conversation.findById(conversationId);
        if (!conv) return;
        const isTenant = conv.tenant.toString() === uid;
        const isOwner = conv.owner.toString() === uid;
        if (!isTenant && !isOwner) return;

        const now = new Date();
        await Message.updateMany(
          { conversation: conv._id, recipient: socket.user._id, readAt: null },
          { $set: { readAt: now } }
        );
        if (isTenant) conv.unreadTenant = 0;
        else conv.unreadOwner = 0;
        await conv.save();

        io.to(`conv:${conversationId}`).emit('messages_read', {
          conversationId,
          readerId: uid,
          readAt: now,
        });
      } catch {
        // ignore read receipt error
      }
    });
  });

  return io;
}
