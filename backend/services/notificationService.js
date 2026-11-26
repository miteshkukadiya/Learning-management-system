const Notification = require('../models/Notification');

let io;

function initializeNotificationSocket(socketServer) {
  io = socketServer;
}

function emitToUser(userId, notification) {
  if (io) io.to(`user:${userId}`).emit('notification:new', notification);
}

async function createNotification(data) {
  try {
    const notification = await Notification.create(data);
    const populated = await Notification.findById(notification._id)
      .populate('sender', 'name profileImage role')
      .populate('course', 'title')
      .lean();
    emitToUser(data.recipient, populated);
    return populated;
  } catch (error) {
    if (error.code === 11000) return null;
    throw error;
  }
}

module.exports = { initializeNotificationSocket, createNotification };