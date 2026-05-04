const express = require('express');
const { body } = require('express-validator');
const crypto = require('crypto');
const mongoose = require('mongoose');
const Lottery = require('../models/Lottery');
const LotteryTicket = require('../models/LotteryTicket');
const Wallet = require('../models/Wallet');
const Transaction = require('../models/Transaction');
const { auth, requireRole, requireKYC } = require('../middleware/auth');
const validate = require('../middleware/validate');
const { sendResponse, sendError } = require('../utils/response');

const router = express.Router();

// GET /api/v1/lottery/active
router.get('/active', async (req, res) => {
  try {
    const lotteries = await Lottery.find({ status: { $in: ['upcoming', 'active'] } }).sort({ end_date: 1 });
    sendResponse(res, 200, lotteries);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch lotteries');
  }
});

// GET /api/v1/lottery/:id
router.get('/:id', async (req, res) => {
  try {
    const lottery = await Lottery.findById(req.params.id).populate('winners.user_id', 'full_name avatar');
    if (!lottery) return sendError(res, 404, 'Lottery not found');
    sendResponse(res, 200, lottery);
  } catch (error) {
    sendError(res, 500, 'Failed to fetch lottery');
  }
});

// POST /api/v1/lottery/:id/buy-tickets
router.post('/:id/buy-tickets', auth, requireKYC, [
  body('ticket_count').isInt({ min: 1, max: 100 }),
], validate, async (req, res) => {
  try {
    const { ticket_count } = req.body;
    const lottery = await Lottery.findById(req.params.id);
    if (!lottery) return sendError(res, 404, 'Lottery not found');
    if (lottery.status !== 'active') return sendError(res, 400, 'Lottery is not active', 'LOTTERY_CLOSED');
    if (new Date() > lottery.end_date) return sendError(res, 400, 'Lottery ticket sales closed', 'LOTTERY_CLOSED');

    const totalCost = ticket_count * lottery.ticket_cost_points;

    const session = await mongoose.startSession();
    session.startTransaction();
    try {
      const wallet = await Wallet.findOne({ owner_id: req.user._id }).session(session);
      if (!wallet || wallet.loyalty_points < totalCost) {
        await session.abortTransaction();
        return sendError(res, 400, 'Insufficient loyalty points', 'INSUFFICIENT_BALANCE');
      }

      await Wallet.findOneAndUpdate({ owner_id: req.user._id }, { $inc: { loyalty_points: -totalCost } }, { session });

      const ticketNumbers = [];
      for (let i = 0; i < ticket_count; i++) {
        ticketNumbers.push(`${lottery._id.toString().slice(-6)}-${Date.now()}-${crypto.randomInt(10000, 99999)}`);
      }

      const ticket = await LotteryTicket.create([{
        lottery_id: lottery._id, user_id: req.user._id,
        ticket_count, ticket_numbers: ticketNumbers, points_spent: totalCost,
      }], { session });

      lottery.total_tickets_sold += ticket_count;
      lottery.pool_total += totalCost;
      await lottery.save({ session });

      await Transaction.create([{
        from_user: req.user._id, amount: totalCost,
        currency: 'POINTS', type: 'lottery_buy', status: 'completed',
        description: `${ticket_count} lottery ticket(s) for ${lottery.lottery_name}`,
        reference_id: lottery._id.toString(),
      }], { session });

      await session.commitTransaction();
      sendResponse(res, 200, { ticket: ticket[0], tickets_purchased: ticket_count, points_spent: totalCost });
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }
  } catch (error) {
    console.error('Buy tickets error:', error);
    sendError(res, 500, 'Failed to purchase tickets');
  }
});

// GET /api/v1/lottery/:id/results
router.get('/:id/results', async (req, res) => {
  try {
    const lottery = await Lottery.findById(req.params.id).populate('winners.user_id', 'full_name avatar');
    if (!lottery) return sendError(res, 404, 'Lottery not found');
    if (lottery.status !== 'completed') return sendError(res, 400, 'Lottery draw not yet completed');
    sendResponse(res, 200, { winners: lottery.winners, pool_total: lottery.pool_total, drawn_at: lottery.drawn_at });
  } catch (error) {
    sendError(res, 500, 'Failed to fetch results');
  }
});

// POST /api/v1/lottery (admin create)
router.post('/', auth, requireRole('admin'), [
  body('lottery_name').trim().notEmpty(),
  body('start_date').isISO8601(),
  body('end_date').isISO8601(),
  body('ticket_cost_points').isInt({ min: 1 }),
], validate, async (req, res) => {
  try {
    const { lottery_name, description, start_date, end_date, ticket_cost_points, platform_fee_pct, winner_count, prize_distribution } = req.body;
    const defaultDistribution = [
      { position: 1, percentage: 40 }, { position: 2, percentage: 20 },
      { position: 3, percentage: 13.33 }, { position: 4, percentage: 13.33 }, { position: 5, percentage: 13.34 },
    ];

    const lottery = await Lottery.create({
      lottery_name, description, start_date, end_date, ticket_cost_points,
      platform_fee_pct: platform_fee_pct || 20,
      winner_count: winner_count || 5,
      prize_distribution: prize_distribution || defaultDistribution,
      status: new Date(start_date) <= new Date() ? 'active' : 'upcoming',
      created_by: req.user._id,
    });
    sendResponse(res, 201, lottery, 'Lottery created');
  } catch (error) {
    sendError(res, 500, 'Failed to create lottery');
  }
});

// POST /api/v1/lottery/:id/draw (admin force draw)
router.post('/:id/draw', auth, requireRole('admin'), async (req, res) => {
  try {
    const lottery = await Lottery.findById(req.params.id);
    if (!lottery) return sendError(res, 404, 'Lottery not found');
    if (lottery.status === 'completed') return sendError(res, 400, 'Lottery already drawn');

    const tickets = await LotteryTicket.find({ lottery_id: lottery._id });
    if (tickets.length === 0) return sendError(res, 400, 'No tickets sold');

    const allTicketEntries = [];
    tickets.forEach(t => {
      t.ticket_numbers.forEach(num => {
        allTicketEntries.push({ user_id: t.user_id, ticket_number: num });
      });
    });

    const seed = crypto.randomBytes(32).toString('hex');
    const platformFee = Math.floor(lottery.pool_total * lottery.platform_fee_pct / 100);
    const prizePool = lottery.pool_total - platformFee;

    const winners = [];
    const usedIndices = new Set();
    const winnerCount = Math.min(lottery.winner_count, allTicketEntries.length);

    for (let i = 0; i < winnerCount; i++) {
      let idx;
      do {
        idx = crypto.randomInt(0, allTicketEntries.length);
      } while (usedIndices.has(idx));
      usedIndices.add(idx);

      const dist = lottery.prize_distribution[i] || { percentage: 0 };
      const prizeAmount = Math.floor(prizePool * dist.percentage / 100);

      winners.push({
        user_id: allTicketEntries[idx].user_id,
        position: i + 1,
        prize_amount: prizeAmount,
        ticket_number: allTicketEntries[idx].ticket_number,
      });

      await Wallet.findOneAndUpdate(
        { owner_id: allTicketEntries[idx].user_id },
        { $inc: { loyalty_points: prizeAmount } }
      );
      await Transaction.create({
        to_user: allTicketEntries[idx].user_id,
        amount: prizeAmount, currency: 'POINTS', type: 'lottery_win',
        status: 'completed', description: `Lottery win - Position ${i + 1} in ${lottery.lottery_name}`,
      });
    }

    lottery.winners = winners;
    lottery.status = 'completed';
    lottery.draw_seed = seed;
    lottery.drawn_at = new Date();
    await lottery.save();

    sendResponse(res, 200, lottery, 'Lottery draw completed');
  } catch (error) {
    console.error('Lottery draw error:', error);
    sendError(res, 500, 'Failed to draw lottery');
  }
});

module.exports = router;
