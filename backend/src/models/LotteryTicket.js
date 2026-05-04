const mongoose = require('mongoose');

const lotteryTicketSchema = new mongoose.Schema({
  lottery_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Lottery', required: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ticket_count: { type: Number, required: true },
  ticket_numbers: [String],
  points_spent: { type: Number, required: true },
}, { timestamps: { createdAt: 'purchased_at', updatedAt: 'updated_at' } });

lotteryTicketSchema.index({ lottery_id: 1 });
lotteryTicketSchema.index({ user_id: 1 });

module.exports = mongoose.model('LotteryTicket', lotteryTicketSchema);
