const express = require('express');
const { body } = require('express-validator');
const Landmark = require('../models/Landmark');
const Review = require('../models/Review');
const Event = require('../models/Event');
const { auth, optionalAuth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/landmarks
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type, district, category, search, lat, lng } = req.query;
    const filter = { is_active: true };
    if (type) filter.type = type;
    if (district) filter.district = district;
    if (category) filter.category = category;
    if (search) {
      filter.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
      ];
    }
    if (lat && lng) {
      filter.location = {
        $near: {
          $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
          $maxDistance: 50000,
        },
      };
    }
    const total = await Landmark.countDocuments(filter);
    const landmarks = await Landmark.find(filter)
      .populate('parent_landmark_id', 'name')
      .sort({ name: 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    sendResponse(res, 200, landmarks, 'Landmarks retrieved', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch landmarks');
  }
});

// POST /api/v1/landmarks (admin)
router.post('/', auth, requireRole('admin'), [
  body('name').trim().notEmpty(),
  body('type').isIn(['landmark', 'attraction']),
  body('district').trim().notEmpty(),
], validate, async (req, res) => {
  try {
    const { name, type, parent_landmark_id, description, district, province, category, images, opening_hours, entrance_fee, contact_info, website, nearby_radius_km } = req.body;
    const coordinates = req.body.coordinates || [80.2707, 6.9271];
    const seo_slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

    const landmark = await Landmark.create({
      name, type, parent_landmark_id, description,
      location: { type: 'Point', coordinates },
      district, province, category, images: images || [],
      opening_hours, entrance_fee, contact_info, website, seo_slug,
      nearby_radius_km: nearby_radius_km || 10, added_by: req.user._id,
    });
    sendResponse(res, 201, landmark, 'Landmark created');
  } catch (error) {
    console.error('Landmark creation error:', error);
    sendError(res, 500, 'Failed to create landmark');
  }
});

// GET /api/v1/landmarks/:id
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const landmark = await Landmark.findById(req.params.id)
      .populate('parent_landmark_id', 'name type');
    if (!landmark) return sendError(res, 404, 'Landmark not found');

    let children = [];
    if (landmark.type === 'landmark') {
      children = await Landmark.find({ parent_landmark_id: landmark._id, is_active: true })
        .select('name type category images average_rating location');
    }
    sendResponse(res, 200, { ...landmark.toObject(), attractions: children });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch landmark');
  }
});

// PATCH /api/v1/landmarks/:id (admin)
router.patch('/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const landmark = await Landmark.findById(req.params.id);
    if (!landmark) return sendError(res, 404, 'Landmark not found');
    const allowedUpdates = ['name', 'description', 'district', 'province', 'category', 'images', 'opening_hours', 'entrance_fee', 'contact_info', 'website', 'nearby_radius_km', 'is_active'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) landmark[field] = req.body[field];
    });
    if (req.body.coordinates) {
      landmark.location = { type: 'Point', coordinates: req.body.coordinates };
    }
    await landmark.save();
    sendResponse(res, 200, landmark, 'Landmark updated');
  } catch (error) {
    sendError(res, 500, 'Failed to update landmark');
  }
});

// GET /api/v1/landmarks/:id/events (nearby events)
router.get('/:id/events', optionalAuth, async (req, res) => {
  try {
    const landmark = await Landmark.findById(req.params.id);
    if (!landmark) return sendError(res, 404, 'Landmark not found');
    const radiusKm = landmark.nearby_radius_km || 10;
    const events = await Event.find({
      status: 'approved',
      end_datetime: { $gte: new Date() },
      location: {
        $near: {
          $geometry: { type: 'Point', coordinates: landmark.location.coordinates },
          $maxDistance: radiusKm * 1000,
        },
      },
    }).populate('created_by', 'full_name avatar').limit(20);
    sendResponse(res, 200, events, 'Nearby events retrieved');
  } catch (error) {
    sendError(res, 500, 'Failed to fetch nearby events');
  }
});

// POST /api/v1/landmarks/:id/review
router.post('/:id/review', auth, [
  body('rating').isInt({ min: 1, max: 5 }),
  body('content').optional().trim().isLength({ max: 500 }),
], validate, async (req, res) => {
  try {
    const landmark = await Landmark.findById(req.params.id);
    if (!landmark) return sendError(res, 404, 'Landmark not found');

    const existingReview = await Review.findOne({ landmark_id: landmark._id, user_id: req.user._id });
    if (existingReview) return sendError(res, 400, 'Already reviewed this landmark');

    const review = await Review.create({
      landmark_id: landmark._id,
      user_id: req.user._id,
      rating: req.body.rating,
      content: req.body.content,
    });

    const allReviews = await Review.find({ landmark_id: landmark._id, status: 'active' });
    landmark.average_rating = allReviews.reduce((sum, r) => sum + r.rating, 0) / allReviews.length;
    landmark.review_count = allReviews.length;
    await landmark.save();

    sendResponse(res, 201, review, 'Review submitted');
  } catch (error) {
    sendError(res, 500, 'Failed to submit review');
  }
});

module.exports = router;
