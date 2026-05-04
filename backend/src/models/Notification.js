const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  type: { type: String, enum: ['event', 'wallet', 'lottery', 'kyc', 'chat', 'system', 'promo', 'matrimonial'], required: true },
  reference_type: { type: String },
  reference_id: { type: mongoose.Schema.Types.ObjectId },
  is_read: { type: Boolean, default: false },
  read_at: { type: Date },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

notificationSchema.index({ user_id: 1, created_at: -1 });
notificationSchema.index({ user_id: 1, is_read: 1 });

module.exports = mongoose.model('Notification', notificationSchema);
