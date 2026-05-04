const express = require('express');
const { auth } = require('../middleware/auth');
const User = require('../models/User');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/users/me
router.get('/me', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password_hash -refresh_tokens -email_verification_token');
    sendResponse(res, 200, user);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch profile');
  }
});

// PATCH /api/v1/users/me
router.patch('/me', auth, async (req, res) => {
  try {
    const allowedUpdates = ['full_name', 'phone', 'avatar'];
    const updates = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true })
      .select('-password_hash -refresh_tokens');
    sendResponse(res, 200, user, 'Profile updated');
  } catch (error) {
    sendError(res, 500, 'Failed to update profile');
  }
});

// GET /api/v1/users/:id/profile
router.get('/:id/profile', auth, async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('full_name avatar role created_at');
    if (!user) return sendError(res, 404, 'User not found');
    sendResponse(res, 200, user);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch user profile');
  }
});

// GET /api/v1/users/search
router.get('/search', auth, async (req, res) => {
  try {
    const { q, page = 1, limit = 20 } = req.query;
    const query = {};
    if (q) {
      query.$or = [
        { full_name: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }
    const total = await User.countDocuments(query);
    const users = await User.find(query)
      .select('full_name email phone avatar role')
      .skip((page - 1) * limit)
      .limit(parseInt(limit));
    sendResponse(res, 200, users, 'Users found', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / limit),
    });
  } catch (error) {
    sendError(res, 500, 'Search failed');
  }
});

module.exports = router;
