const mongoose = require('mongoose');

const promoCodeSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true, uppercase: true, trim: true },
  discount_type: { type: String, enum: ['percentage', 'fixed_LKR'], required: true },
  discount_value: { type: Number, required: true },
  min_purchase: { type: Number, default: 0 },
  max_uses: { type: Number },
  uses_count: { type: Number, default: 0 },
  used_by: [{ user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, used_at: Date }],
  valid_from: { type: Date, required: true },
  valid_until: { type: Date, required: true },
  applicable_to: { type: String, enum: ['events', 'vendors', 'all'], default: 'all' },
  is_active: { type: Boolean, default: true },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  created_by_role: { type: String, enum: ['admin', 'vendor'] },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

promoCodeSchema.index({ code: 1 }, { unique: true });

module.exports = mongoose.model('PromoCode', promoCodeSchema);
