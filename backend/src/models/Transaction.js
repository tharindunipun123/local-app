const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  from_wallet: { type: mongoose.Schema.Types.ObjectId, ref: 'Wallet' },
  to_wallet: { type: mongoose.Schema.Types.ObjectId, ref: 'Wallet' },
  from_user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  to_user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  amount: { type: Number, required: true },
  currency: { type: String, enum: ['LKR', 'POINTS'], required: true },
  type: { type: String, enum: ['deposit', 'deposit_fee', 'spend', 'p2p_transfer', 'event_ticket', 'loyalty_earn', 'loyalty_redeem', 'lottery_buy', 'lottery_win', 'withdrawal_request', 'withdrawal_complete', 'promo_discount', 'corp_topup', 'matrimonial_unlock', 'fee'], required: true },
  status: { type: String, enum: ['pending', 'completed', 'failed', 'reversed'], default: 'completed' },
  description: { type: String },
  reference_id: { type: String },
  metadata: { type: mongoose.Schema.Types.Mixed },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

transactionSchema.index({ from_wallet: 1, created_at: -1 });
transactionSchema.index({ to_wallet: 1, created_at: -1 });
transactionSchema.index({ from_user: 1, created_at: -1 });
transactionSchema.index({ to_user: 1, created_at: -1 });
transactionSchema.index({ type: 1 });
transactionSchema.index({ status: 1 });

module.exports = mongoose.model('Transaction', transactionSchema);
