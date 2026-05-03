const express = require('express');
const User = require('../models/User');
const Event = require('../models/Event');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const KycSubmission = require('../models/KycSubmission');
const VendorProfile = require('../models/VendorProfile');
const Lottery = require('../models/Lottery');
const MatrimonialProfile = require('../models/MatrimonialProfile');
const ChatMessage = require('../models/ChatMessage');
const Notification = require('../models/Notification');
const { auth, requireRole } = require('../middleware/auth');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/admin/dashboard
router.get('/dashboard', auth, requireRole('admin'), async (req, res) => {
  try {
    const [totalUsers, verifiedUsers, kycApproved, activeEvents, pendingEvents, pendingKyc, pendingVendors, activeVendors, pendingWithdrawals, activeLotteries] = await Promise.all([
      User.countDocuments({ role: 'user' }),
      User.countDocuments({ role: 'user', email_verified: true }),
      User.countDocuments({ kyc_status: 'approved' }),
      Event.countDocuments({ status: 'approved' }),
      Event.countDocuments({ status: 'pending' }),
      KycSubmission.countDocuments({ status: 'pending' }),
      VendorProfile.countDocuments({ status: 'pending' }),
      VendorProfile.countDocuments({ status: 'approved' }),
      Transaction.countDocuments({ type: 'withdrawal_request', status: 'pending' }),
      Lottery.countDocuments({ status: { $in: ['upcoming', 'active'] } }),
    ]);

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

    const [deposits7d, transfers7d, deposits30d, transfers30d] = await Promise.all([
      Transaction.aggregate([{ $match: { type: 'deposit', status: 'completed', created_at: { $gte: sevenDaysAgo } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([{ $match: { type: 'p2p_transfer', status: 'completed', created_at: { $gte: sevenDaysAgo } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([{ $match: { type: 'deposit', status: 'completed', created_at: { $gte: thirtyDaysAgo } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
      Transaction.aggregate([{ $match: { type: 'p2p_transfer', status: 'completed', created_at: { $gte: thirtyDaysAgo } } }, { $group: { _id: null, total: { $sum: '$amount' } } }]),
    ]);

    sendResponse(res, 200, {
      users: { total: totalUsers, verified: verifiedUsers, kyc_approved: kycApproved },
      events: { active: activeEvents, pending: pendingEvents },
      vendors: { active: activeVendors, pending: pendingVendors },
      pending_approvals: { events: pendingEvents, kyc: pendingKyc, vendors: pendingVendors, withdrawals: pendingWithdrawals },
      wallet_activity: {
        last_7_days: { deposits: deposits7d[0]?.total || 0, transfers: transfers7d[0]?.total || 0 },
        last_30_days: { deposits: deposits30d[0]?.total || 0, transfers: transfers30d[0]?.total || 0 },
      },
      lottery: { active: activeLotteries },
    });
  } catch (error) {
    console.error('Dashboard error:', error);
    sendError(res, 500, 'Failed to fetch dashboard');
  }
});

// GET /api/v1/admin/events/pending
router.get('/events/pending', auth, requireRole('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const total = await Event.countDocuments({ status: 'pending' });
    const events = await Event.find({ status: 'pending' })
      .populate('created_by', 'full_name email')
      .sort({ created_at: 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    sendResponse(res, 200, events, 'Pending events', { page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch pending events');
  }
});

// PATCH /api/v1/admin/events/:id/status
router.patch('/events/:id/status', auth, requireRole('admin'), async (req, res) => {
  try {
    const { status, reason } = req.body;
    const event = await Event.findById(req.params.id);
    if (!event) return sendError(res, 404, 'Event not found');
    event.status = status;
    if (status === 'rejected') event.rejection_reason = reason;
    await event.save();

    await Notification.create({
      user_id: event.created_by,
      title: status === 'approved' ? 'Event Approved' : 'Event Rejected',
      message: status === 'approved' ? `Your event "${event.title}" has been approved` : `Your event "${event.title}" was rejected: ${reason || 'No reason provided'}`,
      type: 'event',
      reference_type: 'Event',
      reference_id: event._id,
    });

    sendResponse(res, 200, event, `Event ${status}`);
  } catch (error) {
    sendError(res, 500, 'Failed to update event status');
  }
});

// GET /api/v1/admin/kyc/queue
router.get('/kyc/queue', auth, requireRole('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, status = 'pending' } = req.query;
    const filter = {};
    if (status) filter.status = status;
    const total = await KycSubmission.countDocuments(filter);
    const submissions = await KycSubmission.find(filter)
      .populate('user_id', 'full_name email')
      .sort({ created_at: 1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    sendResponse(res, 200, submissions, 'KYC queue', { page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch KYC queue');
  }
});

// PATCH /api/v1/admin/kyc/:id
router.patch('/kyc/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const { status, reason } = req.body;
    const kyc = await KycSubmission.findById(req.params.id);
    if (!kyc) return sendError(res, 404, 'KYC submission not found');
    kyc.status = status;
    if (status === 'rejected') kyc.rejection_reason = reason;
    kyc.reviewed_by = req.user._id;
    kyc.reviewed_at = new Date();
    await kyc.save();

    await User.findByIdAndUpdate(kyc.user_id, { kyc_status: status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : 'not_submitted' });

    await Notification.create({
      user_id: kyc.user_id,
      title: status === 'approved' ? 'KYC Approved' : 'KYC Rejected',
      message: status === 'approved' ? 'Your KYC has been approved. You can now use financial features.' : `KYC rejected: ${reason || 'No reason provided'}`,
      type: 'kyc',
    });

    sendResponse(res, 200, kyc, `KYC ${status}`);
  } catch (error) {
    sendError(res, 500, 'Failed to update KYC status');
  }
});

// GET /api/v1/admin/vendors/pending
router.get('/vendors/pending', auth, requireRole('admin'), async (req, res) => {
  try {
    const vendors = await VendorProfile.find({ status: 'pending' })
      .populate('user_id', 'full_name email');
    sendResponse(res, 200, vendors);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch pending vendors');
  }
});

// PATCH /api/v1/admin/vendors/:id/status
router.patch('/vendors/:id/status', auth, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const vendor = await VendorProfile.findByIdAndUpdate(req.params.id, { status }, { new: true });
    if (!vendor) return sendError(res, 404, 'Vendor not found');
    sendResponse(res, 200, vendor, `Vendor ${status}`);
  } catch (error) {
    sendError(res, 500, 'Failed to update vendor status');
  }
});

// GET /api/v1/admin/withdrawals
router.get('/withdrawals', auth, requireRole('admin'), async (req, res) => {
  try {
    const withdrawals = await Transaction.find({ type: 'withdrawal_request', status: 'pending' })
      .populate('from_user', 'full_name email');
    sendResponse(res, 200, withdrawals);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch withdrawals');
  }
});

// PATCH /api/v1/admin/withdrawals/:id
router.patch('/withdrawals/:id', auth, requireRole('admin'), async (req, res) => {
  try {
    const { action } = req.body;
    const transaction = await Transaction.findById(req.params.id);
    if (!transaction) return sendError(res, 404, 'Transaction not found');

    if (action === 'complete') {
      transaction.status = 'completed';
      transaction.type = 'withdrawal_complete';
    } else if (action === 'reject') {
      transaction.status = 'reversed';
      await Wallet.findOneAndUpdate({ owner_id: transaction.from_user }, { $inc: { cash_balance: transaction.amount } });
    }
    await transaction.save();
    sendResponse(res, 200, transaction, `Withdrawal ${action}d`);
  } catch (error) {
    sendError(res, 500, 'Failed to process withdrawal');
  }
});

// GET /api/v1/admin/users
router.get('/users', auth, requireRole('admin'), async (req, res) => {
  try {
    const { page = 1, limit = 20, role, search } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (search) {
      filter.$or = [
        { full_name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
      ];
    }
    const total = await User.countDocuments(filter);
    const users = await User.find(filter)
      .select('-password_hash -refresh_tokens')
      .sort({ created_at: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    sendResponse(res, 200, users, 'Users', { page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)) });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch users');
  }
});

// GET /api/v1/admin/reported-messages
router.get('/reported-messages', auth, requireRole('admin'), async (req, res) => {
  try {
    const messages = await ChatMessage.find({ is_reported: true })
      .populate('sender_id', 'full_name email')
      .populate('group_id', 'name type')
      .sort({ created_at: -1 });
    sendResponse(res, 200, messages);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch reported messages');
  }
});

// GET /api/v1/admin/matrimonial/pending-photos
router.get('/matrimonial/pending-photos', auth, requireRole('admin'), async (req, res) => {
  try {
    const profiles = await MatrimonialProfile.find({ photo_status: 'pending' })
      .populate('user_id', 'full_name email');
    sendResponse(res, 200, profiles);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch pending photos');
  }
});

// PATCH /api/v1/admin/matrimonial/:id/photo-status
router.patch('/matrimonial/:id/photo-status', auth, requireRole('admin'), async (req, res) => {
  try {
    const { status } = req.body;
    const profile = await MatrimonialProfile.findByIdAndUpdate(req.params.id, { photo_status: status }, { new: true });
    if (!profile) return sendError(res, 404, 'Profile not found');
    sendResponse(res, 200, profile, `Photo ${status}`);
  } catch (error) {
    sendError(res, 500, 'Failed to update photo status');
  }
});

module.exports = router;
