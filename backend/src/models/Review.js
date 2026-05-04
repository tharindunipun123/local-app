const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  landmark_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Landmark', required: true },
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  content: { type: String, maxlength: 500 },
  status: { type: String, enum: ['active', 'reported', 'removed'], default: 'active' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

reviewSchema.index({ landmark_id: 1 });
reviewSchema.index({ user_id: 1 });

module.exports = mongoose.model('Review', reviewSchema);
