const express = require('express');
const { body } = require('express-validator');
const mongoose = require('mongoose');
const MatrimonialProfile = require('../models/MatrimonialProfile');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { auth, requireKYC } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const UNLOCK_COST = 50; // coins per profile unlock

const router = express.Router();

// GET /api/v1/matrimonial/profiles
router.get('/profiles', auth, async (req, res) => {
  try {
    const { gender, religion, district, ethnicity, age_min, age_max, education, page = 1, limit = 20 } = req.query;
    const filter = { status: 'active', photo_status: 'approved' };

    if (gender) filter.gender = gender;
    if (religion) filter.religion = religion;
    if (district) filter.district = district;
    if (ethnicity) filter.ethnicity = ethnicity;
    if (education) filter.education = education;
    if (age_min || age_max) {
      const now = new Date();
      filter.date_of_birth = {};
      if (age_max) filter.date_of_birth.$gte = new Date(now.getFullYear() - parseInt(age_max), now.getMonth(), now.getDate());
      if (age_min) filter.date_of_birth.$lte = new Date(now.getFullYear() - parseInt(age_min), now.getMonth(), now.getDate());
    }

    // Exclude own profile
    filter.user_id = { $ne: req.user._id };

    const total = await MatrimonialProfile.countDocuments(filter);
    const profiles = await MatrimonialProfile.find(filter)
      .select('gender date_of_birth religion ethnicity district occupation height_cm education photos privacy')
      .populate('user_id', 'full_name avatar')
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));

    // Mask data for non-unlocked profiles
    const maskedProfiles = profiles.map(p => {
      const profile = p.toObject();
      const isUnlocked = p.viewed_by?.some(v => v.user_id?.toString() === req.user._id.toString());
      if (!isUnlocked) {
        profile.about_me = undefined;
        profile.family_details = undefined;
        profile.expectations = undefined;
        profile.hobbies = undefined;
        if (profile.photos && profile.photos.length > 1) profile.photos = [profile.photos[0]];
      }
      return profile;
    });

    sendResponse(res, 200, maskedProfiles, 'Profiles retrieved', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch profiles');
  }
});

// POST /api/v1/matrimonial/profile (create)
router.post('/profile', auth, [
  body('gender').isIn(['male', 'female']),
  body('date_of_birth').isISO8601(),
  body('religion').isIn(['buddhist', 'hindu', 'muslim', 'christian', 'other']),
  body('ethnicity').isIn(['sinhalese', 'tamil', 'muslim', 'burgher', 'malay', 'other']),
  body('district').notEmpty(),
], validate, async (req, res) => {
  try {
    const existing = await MatrimonialProfile.findOne({ user_id: req.user._id });
    if (existing) return sendError(res, 400, 'Profile already exists');

    const profile = await MatrimonialProfile.create({ user_id: req.user._id, ...req.body });
    sendResponse(res, 201, profile, 'Matrimonial profile created');
  } catch (error) {
    sendError(res, 500, 'Failed to create profile');
  }
});

// PATCH /api/v1/matrimonial/profile
router.patch('/profile', auth, async (req, res) => {
  try {
    const profile = await MatrimonialProfile.findOne({ user_id: req.user._id });
    if (!profile) return sendError(res, 404, 'Profile not found');

    const allowedUpdates = ['religion', 'ethnicity', 'caste', 'height_cm', 'education', 'occupation', 'income_range', 'district', 'city', 'about_me', 'hobbies', 'family_details', 'expectations', 'photos', 'privacy'];
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) profile[field] = req.body[field];
    });
    if (req.body.photos) profile.photo_status = 'pending';
    await profile.save();
    sendResponse(res, 200, profile, 'Profile updated');
  } catch (error) {
    sendError(res, 500, 'Failed to update profile');
  }
});

// POST /api/v1/matrimonial/unlock/:profileId
router.post('/unlock/:profileId', auth, requireKYC, async (req, res) => {
  try {
    const targetProfile = await MatrimonialProfile.findById(req.params.profileId);
    if (!targetProfile) return sendError(res, 404, 'Profile not found');
    if (targetProfile.user_id.toString() === req.user._id.toString()) {
      return sendError(res, 400, 'Cannot unlock your own profile');
    }

    // Check if already unlocked within 7 days
    const recentView = targetProfile.viewed_by?.find(
      v => v.user_id?.toString() === req.user._id.toString() &&
        v.viewed_at > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
    );
    if (recentView) {
      const fullProfile = await MatrimonialProfile.findById(req.params.profileId).populate('user_id', 'full_name avatar');
      return sendResponse(res, 200, fullProfile, 'Profile already unlocked');
    }

    const wallet = await Wallet.findOne({ owner_id: req.user._id });
    if (!wallet || wallet.loyalty_points < UNLOCK_COST) {
      return sendError(res, 402, 'Insufficient coins to unlock profile', 'PROFILE_LOCKED');
    }

    await Wallet.findOneAndUpdate({ owner_id: req.user._id }, { $inc: { loyalty_points: -UNLOCK_COST } });

    await Transaction.create({
      from_user: req.user._id, amount: UNLOCK_COST,
      currency: 'POINTS', type: 'matrimonial_unlock', status: 'completed',
      description: 'Matrimonial profile unlock',
    });

    targetProfile.viewed_by.push({ user_id: req.user._id, viewed_at: new Date() });
    targetProfile.view_count += 1;
    await targetProfile.save();

    const fullProfile = await MatrimonialProfile.findById(req.params.profileId).populate('user_id', 'full_name avatar');
    sendResponse(res, 200, fullProfile, 'Profile unlocked');
  } catch (error) {
    sendError(res, 500, 'Failed to unlock profile');
  }
});

module.exports = router;
