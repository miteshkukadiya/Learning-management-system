const Notification = require('../models/Notification');

const notificationQuery = (userId) => Notification.find({ recipient: userId })
  .populate('sender', 'name profileImage role')
  .populate('course', 'title')
  .sort({ createdAt: -1 });

exports.getNotifications = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
    const query = { recipient: req.user.id };
    const total = await Notification.countDocuments(query);
    const unreadCount = await Notification.countDocuments({ recipient: req.user.id, readAt: null });
    const notifications = await notificationQuery(req.user.id)
      .skip((page - 1) * limit)
      .limit(limit)
      .lean();
    res.status(200).json({ success: true, notifications, unreadCount, total, page, pages: Math.ceil(total / limit) });
  } catch (error) {
    next(error);
  }
};

exports.markAsRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, recipient: req.user.id, readAt: null },
      { readAt: new Date() },
      { new: true }
    )
      .populate('sender', 'name profileImage role')
      .populate('course', 'title');

    if (!notification) return res.status(404).json({ success: false, message: 'Notification not found' });
    res.status(200).json({ success: true, notification });
  } catch (error) {
    next(error);
  }
};

exports.markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany({ recipient: req.user.id, readAt: null }, { readAt: new Date() });
    res.status(200).json({ success: true, message: 'Notifications marked as read' });
  } catch (error) {
    next(error);
  }
};