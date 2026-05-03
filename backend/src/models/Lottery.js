const mongoose = require('mongoose');

const lotterySchema = new mongoose.Schema({
  lottery_name: { type: String, required: true, trim: true },
  description: { type: String, maxlength: 500 },
  start_date: { type: Date, required: true },
  end_date: { type: Date, required: true },
  ticket_cost_points: { type: Number, required: true },
  platform_fee_pct: { type: Number, default: 20 },
  winner_count: { type: Number, default: 5, min: 1, max: 10 },
  prize_distribution: [{ position: Number, percentage: Number }],
  prize_type: { type: String, enum: ['points'], default: 'points' },
  draw_method: { type: String, enum: ['random'], default: 'random' },
  status: { type: String, enum: ['upcoming', 'active', 'drawing', 'completed', 'cancelled'], default: 'upcoming' },
  total_tickets_sold: { type: Number, default: 0 },
  pool_total: { type: Number, default: 0 },
  winners: [{ user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, position: Number, prize_amount: Number, ticket_number: String }],
  draw_seed: { type: String },
  drawn_at: { type: Date },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

lotterySchema.index({ status: 1, end_date: 1 });

module.exports = mongoose.model('Lottery', lotterySchema);
