const mongoose = require('mongoose');

const matrimonialProfileSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  gender: { type: String, enum: ['male', 'female'], required: true },
  date_of_birth: { type: Date, required: true },
  religion: { type: String, enum: ['buddhist', 'hindu', 'muslim', 'christian', 'other'], required: true },
  ethnicity: { type: String, enum: ['sinhalese', 'tamil', 'muslim', 'burgher', 'malay', 'other'], required: true },
  caste: { type: String },
  height_cm: { type: Number },
  education: { type: String, enum: ['olevel', 'alevel', 'diploma', 'bachelors', 'masters', 'phd', 'professional', 'other'] },
  occupation: { type: String, maxlength: 100 },
  income_range: { type: String, enum: ['below_25k', '25k_50k', '50k_100k', '100k_200k', '200k_500k', 'above_500k', 'not_specified'] },
  district: { type: String, required: true },
  city: { type: String },
  about_me: { type: String, maxlength: 500 },
  hobbies: [String],
  family_details: { type: String, maxlength: 500 },
  expectations: { type: String, maxlength: 500 },
  photos: [String],
  photo_status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  privacy: { show_full_name: { type: Boolean, default: true }, show_photos_to: { type: String, enum: ['all', 'matches_only', 'none'], default: 'all' } },
  status: { type: String, enum: ['active', 'inactive', 'suspended'], default: 'active' },
  view_count: { type: Number, default: 0 },
  viewed_by: [{ user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, viewed_at: Date }],
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

matrimonialProfileSchema.index({ user_id: 1 }, { unique: true });
matrimonialProfileSchema.index({ district: 1 });
matrimonialProfileSchema.index({ gender: 1, religion: 1, district: 1 });

module.exports = mongoose.model('MatrimonialProfile', matrimonialProfileSchema);
