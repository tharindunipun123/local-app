const mongoose = require('mongoose');

const walletSchema = new mongoose.Schema({
  owner_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  owner_type: { type: String, enum: ['user', 'vendor', 'platform'], required: true },
  cash_balance: { type: Number, default: 0, min: 0 },
  loyalty_points: { type: Number, default: 0, min: 0 },
  bonus_points: { type: Number, default: 0, min: 0 },
  work_balance: { type: Number, default: 0, min: 0 },
  points_pool: { type: Number, default: 0, min: 0 },
  total_deposited: { type: Number, default: 0 },
  total_spent: { type: Number, default: 0 },
  is_active: { type: Boolean, default: true },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

walletSchema.index({ owner_id: 1 }, { unique: true });

module.exports = mongoose.model('Wallet', walletSchema);
