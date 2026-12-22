import { Notification } from '../models/Notification.js';

let ioRef = null;

export function setNotificationIO(io) {
  ioRef = io;
}

export async function createNotification({ userId, type = 'system', title, message, link = '' }) {
  try {
    const doc = await Notification.create({
      user: userId,
      type,
      title,
      message,
      link,
    });
    if (ioRef) {
      ioRef.to(`user:${userId.toString()}`).emit('notification', doc);
    }
    return doc;
  } catch (err) {
    console.error('[Notification] Failed to create notification:', err.message);
    return null;
  }
}
