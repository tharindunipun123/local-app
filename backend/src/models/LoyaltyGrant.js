const mongoose = require('mongoose');

const loyaltyGrantSchema = new mongoose.Schema({
  program_id: { type: mongoose.Schema.Types.ObjectId, ref: 'LoyaltyProgram', required: true },
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  points: { type: Number, required: true },
  purchase_amount: { type: Number },
  transaction_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Transaction' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

loyaltyGrantSchema.index({ user_id: 1 });
loyaltyGrantSchema.index({ vendor_id: 1 });

module.exports = mongoose.model('LoyaltyGrant', loyaltyGrantSchema);
