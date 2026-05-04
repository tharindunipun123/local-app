const mongoose = require('mongoose');

const loyaltyProgramSchema = new mongoose.Schema({
  vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  program_name: { type: String, required: true, trim: true },
  description: { type: String, maxlength: 500 },
  earn_rule: { spend_amount: { type: Number, required: true }, points_awarded: { type: Number, required: true } },
  redeem_rule: { points_required: { type: Number, required: true }, reward_description: { type: String, required: true } },
  points_pool: { type: Number, default: 0, min: 0 },
  is_active: { type: Boolean, default: true },
  expiry_policy: { type: String, enum: ['never', 'rolling_days'], default: 'never' },
  expiry_days: { type: Number },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

loyaltyProgramSchema.index({ vendor_id: 1 });

module.exports = mongoose.model('LoyaltyProgram', loyaltyProgramSchema);
