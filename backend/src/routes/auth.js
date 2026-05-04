const express = require('express');
const { body } = require('express-validator');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const User = require('../models/User');
const Wallet = require('../models/Wallet');
const KycSubmission = require('../models/KycSubmission');
const VendorProfile = require('../models/VendorProfile');
const { auth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

const generateAccessToken = (user) => {
  return jwt.sign({ id: user._id, role: user.role, email: user.email }, process.env.JWT_SECRET, { expiresIn: '15m' });
};

const generateRefreshToken = (user) => {
  return jwt.sign({ id: user._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '30d' });
};

// POST /api/v1/auth/register
router.post('/register', [
  body('full_name').trim().isLength({ min: 2, max: 100 }).withMessage('Full name is required (2-100 chars)'),
  body('email').isEmail().normalizeEmail().withMessage('Valid email required'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('phone').optional().trim(),
  body('role').optional().isIn(['user', 'vendor']).withMessage('Role must be user or vendor'),
], validate, async (req, res) => {
  try {
    const { full_name, email, password, phone, role = 'user' } = req.body;
    const existingUser = await User.findOne({ email });
    if (existingUser) return sendError(res, 409, 'Email already registered', 'DUPLICATE_EMAIL');

    const verificationToken = crypto.randomBytes(32).toString('hex');
    const user = new User({
      full_name, email, password_hash: password, phone, role,
      email_verification_token: verificationToken,
      email_verification_expires: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    await user.save();

    // Create wallet
    await Wallet.create({ owner_id: user._id, owner_type: role === 'vendor' ? 'vendor' : 'user' });

    // If vendor, create vendor profile shell
    if (role === 'vendor' && req.body.business_name) {
      await VendorProfile.create({
        user_id: user._id,
        business_name: req.body.business_name,
        category: req.body.business_category || 'other',
        address: req.body.business_address || '',
        business_registration_number: req.body.business_registration_number || '',
      });
    }

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    user.refresh_tokens.push({ token: refreshToken, expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    user.email_verified = true; // Auto-verify for dev
    await user.save();

    res.cookie('access_token', accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 15 * 60 * 1000 });
    res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 30 * 24 * 60 * 60 * 1000 });

    sendResponse(res, 201, {
      user: { id: user._id, full_name: user.full_name, email: user.email, role: user.role, kyc_status: user.kyc_status },
      access_token: accessToken,
      refresh_token: refreshToken,
    }, 'Registration successful');
  } catch (error) {
    console.error('Registration error:', error);
    sendError(res, 500, 'Registration failed');
  }
});

// POST /api/v1/auth/login
router.post('/login', [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], validate, async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user) return sendError(res, 401, 'Invalid credentials');
    if (user.isLocked()) return sendError(res, 423, 'Account locked. Try again later', 'RATE_LIMITED');

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      user.login_attempts = (user.login_attempts || 0) + 1;
      if (user.login_attempts >= 5) {
        user.lock_until = new Date(Date.now() + 15 * 60 * 1000);
        user.login_attempts = 0;
      }
      await user.save();
      return sendError(res, 401, 'Invalid credentials');
    }

    user.login_attempts = 0;
    user.lock_until = undefined;

    const accessToken = generateAccessToken(user);
    const refreshToken = generateRefreshToken(user);
    user.refresh_tokens = user.refresh_tokens.filter(t => t.expires > new Date());
    user.refresh_tokens.push({ token: refreshToken, expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    await user.save();

    res.cookie('access_token', accessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 15 * 60 * 1000 });
    res.cookie('refresh_token', refreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 30 * 24 * 60 * 60 * 1000 });

    sendResponse(res, 200, {
      user: { id: user._id, full_name: user.full_name, email: user.email, role: user.role, kyc_status: user.kyc_status, avatar: user.avatar },
      access_token: accessToken,
      refresh_token: refreshToken,
    }, 'Login successful');
  } catch (error) {
    console.error('Login error:', error);
    sendError(res, 500, 'Login failed');
  }
});

// POST /api/v1/auth/refresh
router.post('/refresh', async (req, res) => {
  try {
    const refreshToken = req.cookies?.refresh_token || req.body.refresh_token;
    if (!refreshToken) return sendError(res, 401, 'Refresh token required');

    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);
    if (!user) return sendError(res, 401, 'User not found');

    const tokenExists = user.refresh_tokens.some(t => t.token === refreshToken);
    if (!tokenExists) return sendError(res, 401, 'Invalid refresh token');

    user.refresh_tokens = user.refresh_tokens.filter(t => t.token !== refreshToken);
    const newAccessToken = generateAccessToken(user);
    const newRefreshToken = generateRefreshToken(user);
    user.refresh_tokens.push({ token: newRefreshToken, expires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) });
    await user.save();

    res.cookie('access_token', newAccessToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 15 * 60 * 1000 });
    res.cookie('refresh_token', newRefreshToken, { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', maxAge: 30 * 24 * 60 * 60 * 1000 });

    sendResponse(res, 200, { access_token: newAccessToken, refresh_token: newRefreshToken }, 'Token refreshed');
  } catch (error) {
    sendError(res, 401, 'Invalid refresh token', 'TOKEN_EXPIRED');
  }
});

// POST /api/v1/auth/logout
router.post('/logout', auth, async (req, res) => {
  try {
    const refreshToken = req.cookies?.refresh_token;
    if (refreshToken) {
      const user = await User.findById(req.user._id);
      user.refresh_tokens = user.refresh_tokens.filter(t => t.token !== refreshToken);
      await user.save();
    }
    res.clearCookie('access_token');
    res.clearCookie('refresh_token');
    sendResponse(res, 200, null, 'Logged out successfully');
  } catch (error) {
    sendError(res, 500, 'Logout failed');
  }
});

// POST /api/v1/auth/kyc/submit
router.post('/kyc/submit', auth, [
  body('nic_number').notEmpty().withMessage('NIC number required'),
  body('full_legal_name').notEmpty().withMessage('Full legal name required'),
  body('date_of_birth').isISO8601().withMessage('Valid date of birth required'),
  body('phone_number').notEmpty().withMessage('Phone number required'),
  body('bank_account_number').notEmpty().withMessage('Bank account number required'),
  body('bank_name').notEmpty().withMessage('Bank name required'),
  body('address').notEmpty().withMessage('Address required'),
], validate, async (req, res) => {
  try {
    const existing = await KycSubmission.findOne({ user_id: req.user._id, status: { $in: ['pending', 'approved'] } });
    if (existing) return sendError(res, 400, 'KYC already submitted or approved');

    const kyc = await KycSubmission.create({
      user_id: req.user._id,
      nic_number: req.body.nic_number,
      nic_front_url: req.body.nic_front_url || '/placeholder-nic-front.jpg',
      nic_back_url: req.body.nic_back_url || '/placeholder-nic-back.jpg',
      full_legal_name: req.body.full_legal_name,
      date_of_birth: req.body.date_of_birth,
      phone_number: req.body.phone_number,
      bank_account_number: req.body.bank_account_number,
      bank_name: req.body.bank_name,
      address: req.body.address,
    });

    await User.findByIdAndUpdate(req.user._id, { kyc_status: 'pending' });
    sendResponse(res, 201, kyc, 'KYC submitted for review');
  } catch (error) {
    console.error('KYC submission error:', error);
    sendError(res, 500, 'KYC submission failed');
  }
});

// GET /api/v1/auth/kyc/status
router.get('/kyc/status', auth, async (req, res) => {
  try {
    const kyc = await KycSubmission.findOne({ user_id: req.user._id }).sort({ created_at: -1 });
    sendResponse(res, 200, { kyc_status: req.user.kyc_status, submission: kyc });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch KYC status');
  }
});

module.exports = router;
