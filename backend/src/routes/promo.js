const express = require('express');
const { body } = require('express-validator');
const PromoCode = require('../models/PromoCode');
const { auth, requireRole } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// POST /api/v1/promo/validate
router.post('/validate', auth, [
  body('code').trim().notEmpty(),
], validate, async (req, res) => {
  try {
    const promo = await PromoCode.findOne({ code: req.body.code.toUpperCase(), is_active: true });
    if (!promo) return sendError(res, 404, 'Promo code not found');
    if (new Date() > promo.valid_until) return sendError(res, 400, 'Promo code expired', 'PROMO_EXPIRED');
    if (new Date() < promo.valid_from) return sendError(res, 400, 'Promo code not yet active');
    if (promo.max_uses && promo.uses_count >= promo.max_uses) return sendError(res, 400, 'Promo code usage limit reached', 'PROMO_MAX_USES');

    const alreadyUsed = promo.used_by.some(u => u.user_id.toString() === req.user._id.toString());
    if (alreadyUsed) return sendError(res, 400, 'Promo code already used');

    sendResponse(res, 200, {
      code: promo.code, discount_type: promo.discount_type,
      discount_value: promo.discount_value, applicable_to: promo.applicable_to,
    }, 'Promo code valid');
  } catch (error) {
    sendError(res, 500, 'Failed to validate promo code');
  }
});

// POST /api/v1/promo/redeem
router.post('/redeem', auth, [
  body('code').trim().notEmpty(),
  body('purchase_amount').isFloat({ min: 0 }),
], validate, async (req, res) => {
  try {
    const promo = await PromoCode.findOne({ code: req.body.code.toUpperCase(), is_active: true });
    if (!promo) return sendError(res, 404, 'Promo code not found');
    if (new Date() > promo.valid_until) return sendError(res, 400, 'Promo code expired', 'PROMO_EXPIRED');
    if (promo.max_uses && promo.uses_count >= promo.max_uses) return sendError(res, 400, 'Usage limit reached', 'PROMO_MAX_USES');
    if (req.body.purchase_amount < promo.min_purchase) return sendError(res, 400, `Minimum purchase: Rs. ${promo.min_purchase}`);

    const alreadyUsed = promo.used_by.some(u => u.user_id.toString() === req.user._id.toString());
    if (alreadyUsed) return sendError(res, 400, 'Already used this promo code');

    let discount = promo.discount_type === 'percentage'
      ? Math.round(req.body.purchase_amount * promo.discount_value / 100)
      : promo.discount_value;
    discount = Math.min(discount, req.body.purchase_amount);

    promo.uses_count += 1;
    promo.used_by.push({ user_id: req.user._id, used_at: new Date() });
    await promo.save();

    sendResponse(res, 200, { discount, final_amount: req.body.purchase_amount - discount }, 'Promo code redeemed');
  } catch (error) {
    sendError(res, 500, 'Failed to redeem promo code');
  }
});

// POST /api/v1/promo (admin/vendor create)
router.post('/', auth, requireRole('admin', 'vendor'), [
  body('code').trim().notEmpty(),
  body('discount_type').isIn(['percentage', 'fixed_LKR']),
  body('discount_value').isFloat({ min: 0 }),
  body('valid_from').isISO8601(),
  body('valid_until').isISO8601(),
], validate, async (req, res) => {
  try {
    const promo = await PromoCode.create({
      ...req.body,
      code: req.body.code.toUpperCase(),
      created_by: req.user._id,
      created_by_role: req.user.role,
    });
    sendResponse(res, 201, promo, 'Promo code created');
  } catch (error) {
    if (error.code === 11000) return sendError(res, 409, 'Promo code already exists');
    sendError(res, 500, 'Failed to create promo code');
  }
});

// GET /api/v1/promo (admin/vendor list)
router.get('/', auth, requireRole('admin', 'vendor'), async (req, res) => {
  try {
    const filter = req.user.role === 'admin' ? {} : { created_by: req.user._id };
    const promos = await PromoCode.find(filter).sort({ created_at: -1 });
    sendResponse(res, 200, promos);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch promo codes');
  }
});

module.exports = router;
