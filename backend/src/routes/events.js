const express = require('express');
const { body, query } = require('express-validator');
const Event = require('../models/Event');
const ChatGroup = require('../models/ChatGroup');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/events - List events with filters
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 12, category, status = 'approved', search, lat, lng, radius = 10, featured, sort = 'start_datetime' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    if (category) filter.category = category;
    if (featured === 'true') filter.is_featured = true;
    if (search) {
      filter.$or = [
        { title: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { tags: { $in: [new RegExp(search, 'i')] } },
      ];
    }
    if (lat && lng) {
      filter.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: parseInt(radius) * 1000,
        },
      };
    }
    const sortObj = sort === 'newest' ? { created_at: -1 } : sort === 'popular' ? { attendee_count: -1 } : { start_datetime: 1 };
    const total = await Event.countDocuments(filter);
    const events = await Event.find(filter)
      .populate('created_by', 'full_name avatar')
      .sort(sortObj)
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    sendResponse(res, 200, events, 'Events retrieved', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    console.error('Event list error:', error);
    sendError(res, 500, 'Failed to fetch events');
  }
});

// GET /api/v1/events/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('created_by', 'full_name avatar')
      .populate('landmark_ref', 'name type');
    if (!event) return sendError(res, 404, 'Event not found');
    if (event.status !== 'approved' && (!req.user || (req.user._id.toString() !== event.created_by._id.toString() && req.user.role !== 'admin'))) {
      return sendError(res, 403, 'Event not approved', 'EVENT_NOT_APPROVED');
    }
    event.views += 1;
    await event.save();
    sendResponse(res, 200, event);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch event');
  }
});

// POST /api/v1/events - Create event
router.post('/', auth, [
  body('title').trim().isLength({ min: 1, max: 120 }).withMessage('Title required (max 120 chars)'),
  body('description').trim().isLength({ min: 1, max: 2000 }).withMessage('Description required (max 2000 chars)'),
  body('category').isIn(['musical', 'dansal', 'shramadana', 'cultural', 'sports', 'meetup', 'matrimonial', 'religious', 'other']),
  body('event_type').isIn(['free', 'paid_inapp', 'paid_external']),
  body('location_label').notEmpty(),
  body('start_datetime').isISO8601(),
  body('end_datetime').isISO8601(),
], validate, async (req, res) => {
  try {
    const { title, description, category, event_type, location_label, start_datetime, end_datetime, ticket_price, external_link, images, max_attendees, tags, chat_enabled, landmark_ref } = req.body;
    const coordinates = req.body.coordinates || [80.2707, 6.9271]; // Default Colombo

    const event = await Event.create({
      title, description, category, event_type,
      location: { type: 'Point', coordinates },
      location_label, landmark_ref, start_datetime, end_datetime,
      created_by: req.user._id, ticket_price, external_link,
      images: images || [], max_attendees, tags: tags || [], chat_enabled,
    });

    if (chat_enabled) {
      await ChatGroup.create({
        name: `Event: ${title}`,
        type: 'event_group',
        event_id: event._id,
        members: [req.user._id],
        admins: [req.user._id],
        is_public: true,
      });
    }

    sendResponse(res, 201, event, 'Event created and pending approval');
  } catch (error) {
    console.error('Event creation error:', error);
    sendError(res, 500, 'Failed to create event');
  }
});

// PATCH /api/v1/events/:id
router.patch('/:id', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 404, 'Event not found');
    if (event.created_by.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return sendError(res, 403, 'Not authorized');
    }
    const allowedUpdates = ['title', 'description', 'category', 'event_type', 'location_label', 'start_datetime', 'end_datetime', 'ticket_price', 'external_link', 'images', 'max_attendees', 'tags', 'chat_enabled'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) event[field] = req.body[field];
    });
    if (req.body.coordinates) {
      event.location = { type: 'Point', coordinates: req.body.coordinates };
    }
    await event.save();
    sendResponse(res, 200, event, 'Event updated');
  } catch (error) {
    sendError(res, 500, 'Failed to update event');
  }
});

// DELETE /api/v1/events/:id
router.delete('/:id', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 404, 'Event not found');
    if (event.created_by.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return sendError(res, 403, 'Not authorized');
    }
    event.status = 'cancelled';
    await event.save();
    sendResponse(res, 200, null, 'Event cancelled');
  } catch (error) {
    sendError(res, 500, 'Failed to cancel event');
  }
});

// POST /api/v1/events/:id/attend
router.post('/:id/attend', auth, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 404, 'Event not found');
    if (event.status !== 'approved') return sendError(res, 403, 'Event not approved');
    if (event.max_attendees && event.attendee_count >= event.max_attendees) {
      return sendError(res, 400, 'Event is full');
    }
    if (event.attendees.includes(req.user._id)) {
      return sendError(res, 400, 'Already attending');
    }
    event.attendees.push(req.user._id);
    event.attendee_count += 1;
    await event.save();

    if (event.chat_enabled) {
      await ChatGroup.findOneAndUpdate(
        { event_id: event._id },
        { $addToSet: { members: req.user._id } }
      );
    }
    sendResponse(res, 200, event, 'RSVP successful');
  } catch (error) {
    sendError(res, 500, 'Failed to attend event');
  }
});

// POST /api/v1/events/:id/approve (admin)
router.post('/:id/approve', auth, requireRole('admin'), async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 404, 'Event not found');
    const { action, reason } = req.body; // action: 'approve' | 'reject'
    if (action === 'approve') {
      event.status = 'approved';
    } else if (action === 'reject') {
      event.status = 'rejected';
      event.rejection_reason = reason || 'Rejected by admin';
    }
    await event.save();
    sendResponse(res, 200, event, `Event ${action}d`);
  } catch (error) {
    sendError(res, 500, 'Failed to update event status');
  }
});

module.exports = router;
