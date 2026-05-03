const mongoose = require('mongoose');

const landmarkSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  type: { type: String, enum: ['landmark', 'attraction'], required: true },
  parent_landmark_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Landmark' },
  description: { type: String, maxlength: 3000 },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } },
  district: { type: String, required: true },
  province: { type: String },
  category: { type: String, enum: ['historical', 'religious', 'natural', 'beach', 'wildlife', 'urban', 'cultural', 'adventure', 'other'], default: 'other' },
  images: [String],
  opening_hours: { type: String },
  entrance_fee: { type: String },
  contact_info: { type: String },
  website: { type: String },
  seo_slug: { type: String, unique: true },
  average_rating: { type: Number, default: 0 },
  review_count: { type: Number, default: 0 },
  nearby_radius_km: { type: Number, default: 10 },
  is_active: { type: Boolean, default: true },
  added_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

landmarkSchema.index({ location: '2dsphere' });
landmarkSchema.index({ seo_slug: 1 }, { unique: true });
landmarkSchema.index({ parent_landmark_id: 1 });
landmarkSchema.index({ type: 1, district: 1 });

module.exports = mongoose.model('Landmark', landmarkSchema);
