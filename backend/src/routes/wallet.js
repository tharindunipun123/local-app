const express = require('express');
const { body } = require('express-validator');
const mongoose = require('mongoose');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const User = require('../models/User');
const { auth, requireKYC } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/wallet/balance
router.get('/balance', auth, async (req, res) => {
  try {
    let wallet = await Wallet.findOne({ owner_id: req.user._id });
    if (!wallet) {
      wallet = await Wallet.create({
        owner_id: req.user._id,
        owner_type: req.user.role === 'vendor' ? 'vendor' : 'user',
      });
    }
    sendResponse(res, 200, wallet);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch balance');
  }
});

// POST /api/v1/wallet/deposit
router.post('/deposit', auth, requireKYC, [
  body('amount').isFloat({ min: 100 }).withMessage('Minimum deposit is Rs. 100'),
], validate, async (req, res) => {
  try {
    const { amount } = req.body;
    const feePercent = parseFloat(process.env.DEPOSIT_FEE_PERCENT || '2.5');
    const fee = Math.round(amount * feePercent / 100);
    const creditAmount = amount - fee;

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      const wallet = await Wallet.findOneAndUpdate(
        { owner_id: req.user._id },
        { $inc: { cash_balance: creditAmount, total_deposited: amount } },
        { new: true, session }
      );

      await Transaction.create([{
        to_wallet: wallet._id, to_user: req.user._id,
        amount: creditAmount, currency: 'LKR', type: 'deposit',
        status: 'completed', description: `Deposit of Rs. ${amount} (fee: Rs. ${fee})`,
      }], { session });

      if (fee > 0) {
        await Transaction.create([{
          from_wallet: wallet._id, from_user: req.user._id,
          amount: fee, currency: 'LKR', type: 'deposit_fee',
          status: 'completed', description: `Deposit fee (${feePercent}%)`,
        }], { session });
      }

      await session.commitTransaction();
      sendResponse(res, 200, { wallet, fee, credited: creditAmount }, 'Deposit successful');
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error('Deposit error:', error);
    sendError(res, 500, 'Deposit failed');
  }
});

// POST /api/v1/wallet/transfer
router.post('/transfer', auth, requireKYC, [
  body('recipient').notEmpty().withMessage('Recipient identifier required'),
  body('amount').isFloat({ min: 1 }).withMessage('Amount must be positive'),
], validate, async (req, res) => {
  try {
    const { recipient, amount, description } = req.body;
    const recipientUser = await User.findOne({
      $or: [{ email: recipient }, { phone: recipient }, { _id: mongoose.isValidObjectId(recipient) ? recipient : undefined }],
    });
    if (!recipientUser) return sendError(res, 404, 'Recipient not found');
    if (recipientUser._id.toString() === req.user._id.toString()) return sendError(res, 400, 'Cannot transfer to yourself');

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      const senderWallet = await Wallet.findOne({ owner_id: req.user._id }).session(session);
      if (!senderWallet || senderWallet.cash_balance < amount) {
        await session.abortTransaction();
        return sendError(res, 400, 'Insufficient balance', 'INSUFFICIENT_BALANCE');
      }

      await Wallet.findOneAndUpdate({ owner_id: req.user._id }, { $inc: { cash_balance: -amount, total_spent: amount } }, { session });
      const recipientWallet = await Wallet.findOneAndUpdate(
        { owner_id: recipientUser._id },
        { $inc: { cash_balance: amount } },
        { new: true, session, upsert: true, setDefaultsOnInsert: true }
      );

      await Transaction.create([{
        from_wallet: senderWallet._id, to_wallet: recipientWallet._id,
        from_user: req.user._id, to_user: recipientUser._id,
        amount, currency: 'LKR', type: 'p2p_transfer',
        status: 'completed', description: description || `Transfer to ${recipientUser.full_name}`,
      }], { session });

      await session.commitTransaction();
      const updatedWallet = await Wallet.findOne({ owner_id: req.user._id });
      sendResponse(res, 200, { wallet: updatedWallet }, 'Transfer successful');
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error('Transfer error:', error);
    sendError(res, 500, 'Transfer failed');
  }
});

// GET /api/v1/wallet/transactions
router.get('/transactions', auth, async (req, res) => {
  try {
    const { page = 1, limit = 20, type } = req.query;
    const wallet = await Wallet.findOne({ owner_id: req.user._id });
    if (!wallet) return sendResponse(res, 200, [], 'No transactions');

    const filter = { $or: [{ from_user: req.user._id }, { to_user: req.user._id }] };
    if (type) filter.type = type;

    const total = await Transaction.countDocuments(filter);
    const transactions = await Transaction.find(filter)
      .populate('from_user', 'full_name')
      .populate('to_user', 'full_name')
      .sort({ created_at: -1 })
      .skip((parseInt(page) - 1) * parseInt(limit))
      .limit(parseInt(limit));
    sendResponse(res, 200, transactions, 'Transactions retrieved', {
      page: parseInt(page), limit: parseInt(limit), total, total_pages: Math.ceil(total / parseInt(limit)),
    });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch transactions');
  }
});

// POST /api/v1/wallet/withdraw-request (vendor)
router.post('/withdraw-request', auth, requireKYC, [
  body('amount').isFloat({ min: 1000 }).withMessage('Minimum withdrawal is Rs. 1000'),
], validate, async (req, res) => {
  try {
    if (req.user.role !== 'vendor') return sendError(res, 403, 'Only vendors can withdraw');
    const { amount } = req.body;
    const wallet = await Wallet.findOne({ owner_id: req.user._id });
    if (!wallet || wallet.cash_balance < amount) {
      return sendError(res, 400, 'Insufficient balance', 'INSUFFICIENT_BALANCE');
    }

    await Wallet.findOneAndUpdate({ owner_id: req.user._id }, { $inc: { cash_balance: -amount } });

    const transaction = await Transaction.create({
      from_wallet: wallet._id, from_user: req.user._id,
      amount, currency: 'LKR', type: 'withdrawal_request',
      status: 'pending', description: `Withdrawal request for Rs. ${amount}`,
    });
    sendResponse(res, 200, transaction, 'Withdrawal request submitted');
  } catch (error) {
    sendError(res, 500, 'Withdrawal request failed');
  }
});

module.exports = router;
