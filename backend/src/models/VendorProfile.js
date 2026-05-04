const mongoose = require('mongoose');

const vendorProfileSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  business_name: { type: String, required: true, trim: true },
  business_registration_number: { type: String, trim: true },
  category: { type: String, enum: ['food', 'retail', 'services', 'hospitality', 'entertainment', 'health', 'education', 'other'], required: true },
  description: { type: String, maxlength: 1000 },
  address: { type: String, required: true },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], default: [0, 0] } },
  phone: { type: String },
  email: { type: String },
  bank_details: { bank_name: String, account_number: String, branch: String },
  logo: { type: String },
  images: [String],
  status: { type: String, enum: ['pending', 'approved', 'suspended', 'rejected'], default: 'pending' },
  is_corporate: { type: Boolean, default: false },
  linked_users: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

vendorProfileSchema.index({ user_id: 1 }, { unique: true });
vendorProfileSchema.index({ location: '2dsphere' });

module.exports = mongoose.model('VendorProfile', vendorProfileSchema);
