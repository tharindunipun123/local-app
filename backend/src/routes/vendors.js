const express = require('express');
const { body } = require('express-validator');
const crypto = require('crypto');
const VendorProfile = require('../models/VendorProfile');
const LoyaltyProgram = require('../models/LoyaltyProgram');
const LoyaltyGrant = require('../models/LoyaltyGrant');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { auth, requireRole, requireKYC } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/vendors/me
router.get('/me', auth, requireRole('vendor'), async (req, res) => {
  try {
    const profile = await VendorProfile.findOne({ user_id: req.user._id });
    const wallet = await Wallet.findOne({ owner_id: req.user._id });
    sendResponse(res, 200, { profile, wallet });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch vendor profile');
  }
});

// PATCH /api/v1/vendors/me
router.patch('/me', auth, requireRole('vendor'), async (req, res) => {
  try {
    const allowedUpdates = ['business_name', 'category', 'description', 'address', 'phone', 'email', 'logo', 'images'];
    const updates = {};
    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });
    if (req.body.coordinates) {
      updates.location = { type: 'Point', coordinates: req.body.coordinates };
    }
    const profile = await VendorProfile.findOneAndUpdate({ user_id: req.user._id }, updates, { new: true });
    sendResponse(res, 200, profile, 'Vendor profile updated');
  } catch (error) {
    sendError(res, 500, 'Failed to update vendor profile');
  }
});

// POST /api/v1/vendors/loyalty-programs
router.post('/loyalty-programs', auth, requireRole('vendor'), [
  body('program_name').trim().notEmpty(),
  body('earn_rule.spend_amount').isNumeric(),
  body('earn_rule.points_awarded').isNumeric(),
  body('redeem_rule.points_required').isNumeric(),
  body('redeem_rule.reward_description').notEmpty(),
], validate, async (req, res) => {
  try {
    const program = await LoyaltyProgram.create({
      vendor_id: req.user._id,
      ...req.body,
    });
    sendResponse(res, 201, program, 'Loyalty program created');
  } catch (error) {
    sendError(res, 500, 'Failed to create loyalty program');
  }
});

// GET /api/v1/vendors/loyalty-programs
router.get('/loyalty-programs', auth, requireRole('vendor'), async (req, res) => {
  try {
    const programs = await LoyaltyProgram.find({ vendor_id: req.user._id });
    sendResponse(res, 200, programs);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch loyalty programs');
  }
});

// POST /api/v1/vendors/grant-points
router.post('/grant-points', auth, requireRole('vendor'), [
  body('user_id').notEmpty(),
  body('program_id').notEmpty(),
  body('purchase_amount').isNumeric(),
], validate, async (req, res) => {
  try {
    const { user_id, program_id, purchase_amount } = req.body;
    const program = await LoyaltyProgram.findOne({ _id: program_id, vendor_id: req.user._id });
    if (!program) return sendError(res, 404, 'Loyalty program not found');
    if (!program.is_active) return sendError(res, 400, 'Program is inactive');

    const pointsToGrant = Math.floor((purchase_amount / program.earn_rule.spend_amount) * program.earn_rule.points_awarded);
    if (pointsToGrant <= 0) return sendError(res, 400, 'Purchase amount too low for points');
    if (program.points_pool < pointsToGrant) return sendError(res, 400, 'Insufficient points pool');

    const session = await require('mongoose').startSession();
    session.startTransaction();
    try {
      program.points_pool -= pointsToGrant;
      await program.save({ session });

      await Wallet.findOneAndUpdate(
        { owner_id: user_id },
        { $inc: { loyalty_points: pointsToGrant } },
        { session }
      );

      const vendorWallet = await Wallet.findOne({ owner_id: req.user._id });
      const userWallet = await Wallet.findOne({ owner_id: user_id });

      const transaction = await Transaction.create([{
        from_wallet: vendorWallet._id,
        to_wallet: userWallet._id,
        from_user: req.user._id,
        to_user: user_id,
        amount: pointsToGrant,
        currency: 'POINTS',
        type: 'loyalty_earn',
        status: 'completed',
        description: `Loyalty points earned from ${program.program_name}`,
      }], { session });

      const grant = await LoyaltyGrant.create([{
        program_id, vendor_id: req.user._id, user_id,
        points: pointsToGrant, purchase_amount,
        transaction_id: transaction[0]._id,
      }], { session });

      await session.commitTransaction();
      sendResponse(res, 200, { points_granted: pointsToGrant, grant: grant[0] }, 'Points granted successfully');
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error('Grant points error:', error);
    sendError(res, 500, 'Failed to grant points');
  }
});

// GET /api/v1/vendors/users (linked users)
router.get('/users', auth, requireRole('vendor'), async (req, res) => {
  try {
    const grants = await LoyaltyGrant.find({ vendor_id: req.user._id })
      .populate('user_id', 'full_name email avatar');
    const uniqueUsers = [...new Map(grants.map(g => [g.user_id._id.toString(), g.user_id])).values()];
    sendResponse(res, 200, uniqueUsers);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch linked users');
  }
});

// GET /api/v1/vendors/qr-token
router.get('/qr-token', auth, async (req, res) => {
  try {
    const timestamp = Date.now();
    const payload = `${req.user._id}:${timestamp}`;
    const hmac = crypto.createHmac('sha256', process.env.JWT_SECRET).update(payload).digest('hex');
    const qrData = JSON.stringify({ user_id: req.user._id, timestamp, signature: hmac });
    sendResponse(res, 200, { qr_data: qrData, expires_at: new Date(timestamp + 24 * 60 * 60 * 1000) });
  } catch (error) {
    sendError(res, 500, 'Failed to generate QR token');
  }
});

// POST /api/v1/vendors/validate-qr
router.post('/validate-qr', auth, requireRole('vendor'), [
  body('qr_data').notEmpty(),
], validate, async (req, res) => {
  try {
    const qrData = JSON.parse(req.body.qr_data);
    const { user_id, timestamp, signature } = qrData;
    const payload = `${user_id}:${timestamp}`;
    const expectedHmac = crypto.createHmac('sha256', process.env.JWT_SECRET).update(payload).digest('hex');
    if (signature !== expectedHmac) return sendError(res, 401, 'Invalid QR token', 'INVALID_QR_TOKEN');
    if (Date.now() - timestamp > 24 * 60 * 60 * 1000) return sendError(res, 401, 'QR token expired', 'INVALID_QR_TOKEN');

    const user = await User.findById(user_id).select('full_name email avatar');
    if (!user) return sendError(res, 404, 'User not found');
    sendResponse(res, 200, { user, valid: true });
  } catch (error) {
    sendError(res, 400, 'Invalid QR data', 'INVALID_QR_TOKEN');
  }
});

module.exports = router;
