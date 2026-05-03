const express = require('express');
const Notification = require('../models/Notification');
const { auth } = require('../middleware/auth');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/notifications
router.get('/', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, unread } = req.query;
    const filter = { user_id: req.user._id };
    if (unread === 'true') filter.is_read = false;

    const total = await Notification.countDocuments(filter);
    const notifications = await Notification.find(filter)
      .sort({ created_at: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    const unreadCount = await Notification.countDocuments({ user_id: req.user._id, is_read: false });

    sendResponse(res, 200, { notifications, unread_count: unreadCount }, 'Notifications retrieved', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch notifications');
  }
});

// PATCH /api/v1/notifications/:id/read
router.patch('/:id/read', auth, async (req, res) => {
  try {
    const notification = await Notification.findOneAndUpdate(
      { _id: req.params.id, user_id: req.user._id },
      { is_read: true, read_at: new Date() },
      { new: true }
    );
    if (!notification) return sendError(res, 404, 'Notification not found');
    sendResponse(res, 200, notification, 'Marked as read');
  } catch (error) {
    sendError(res, 500, 'Failed to update notification');
  }
});

// PATCH /api/v1/notifications/read-all
router.patch('/read-all', auth, async (req, res) => {
  try {
    await Notification.updateMany(
      { user_id: req.user._id, is_read: false },
      { is_read: true, read_at: new Date() }
    );
    sendResponse(res, 200, null, 'All notifications marked as read');
  } catch (error) {
    sendError(res, 500, 'Failed to mark all as read');
  }
});

module.exports = router;
