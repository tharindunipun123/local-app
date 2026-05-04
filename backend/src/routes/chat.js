const express = require('express');
const { body } = require('express-validator');
const ChatGroup = require('../models/ChatGroup');
const ChatMessage = require('../models/ChatMessage');
const { auth } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/chat/groups
router.get('/groups', auth, async (req, res) => {
  try {
    const groups = await ChatGroup.find({ members: req.user._id, is_archived: false })
      .populate('members', 'full_name avatar')
      .sort({ last_message_at: -1 });
    sendResponse(res, 200, groups);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch chat groups');
  }
});

// GET /api/v1/chat/groups/:id/messages
router.get('/groups/:id/messages', auth, async (req, res) => {
  try {
    const group = await ChatGroup.findById(req.params.id);
    if (!group) return sendError(res, 404, 'Group not found');
    if (!group.members.includes(req.user._id)) return sendError(res, 403, 'Not a member of this group');

    const { page = 1, limit = 50 } = req.query;
    const total = await ChatMessage.countDocuments({ group_id: group._id });
    const messages = await ChatMessage.find({ group_id: group._id })
      .populate('sender_id', 'full_name avatar')
      .sort({ created_at: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    sendResponse(res, 200, messages.reverse(), 'Messages retrieved', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch messages');
  }
});

// POST /api/v1/chat/groups/:id/messages
router.post('/groups/:id/messages', auth, [
  body('content').trim().isLength({ min: 1, max: 2000 }),
], validate, async (req, res) => {
  try {
    const group = await ChatGroup.findById(req.params.id);
    if (!group) return sendError(res, 404, 'Group not found');
    if (!group.members.includes(req.user._id)) return sendError(res, 403, 'Not a member');
    if (group.is_archived) return sendError(res, 400, 'Group is archived');

    const message = await ChatMessage.create({
      group_id: group._id,
      sender_id: req.user._id,
      content: req.body.content,
      type: req.body.type || 'text',
      read_by: [req.user._id],
    });

    group.last_message_at = new Date();
    await group.save();

    const populated = await ChatMessage.findById(message._id).populate('sender_id', 'full_name avatar');
    sendResponse(res, 201, populated, 'Message sent');
  } catch (error) {
    sendError(res, 500, 'Failed to send message');
  }
});

// POST /api/v1/chat/groups (create DM or group)
router.post('/groups', auth, [
  body('type').isIn(['direct_message', 'event_group']),
], validate, async (req, res) => {
  try {
    const { type, name, member_ids = [] } = req.body;
    if (type === 'direct_message') {
      if (member_ids.length !== 1) return sendError(res, 400, 'DM requires exactly one other member');
      const existing = await ChatGroup.findOne({
        type: 'direct_message',
        members: { $all: [req.user._id, member_ids[0]], $size: 2 },
      });
      if (existing) return sendResponse(res, 200, existing, 'Existing conversation found');
    }

    const group = await ChatGroup.create({
      name: name || (type === 'direct_message' ? 'Direct Message' : 'Group Chat'),
      type,
      members: [req.user._id, ...member_ids],
      admins: [req.user._id],
    });
    sendResponse(res, 201, group, 'Chat group created');
  } catch (error) {
    sendError(res, 500, 'Failed to create chat group');
  }
});

// POST /api/v1/chat/groups/:id/report
router.post('/groups/:id/report', auth, [
  body('message_id').notEmpty(),
], validate, async (req, res) => {
  try {
    const message = await ChatMessage.findOne({ _id: req.body.message_id, group_id: req.params.id });
    if (!message) return sendError(res, 404, 'Message not found');
    message.is_reported = true;
    message.reported_by.push(req.user._id);
    await message.save();
    sendResponse(res, 200, null, 'Message reported');
  } catch (error) {
    sendError(res, 500, 'Failed to report message');
  }
});

module.exports = router;
