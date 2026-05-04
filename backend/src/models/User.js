const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, sparse: true, trim: true },
  password_hash: { type: String, required: true },
  full_name: { type: String, required: true, trim: true },
  role: { type: String, enum: ['admin', 'vendor', 'user'], default: 'user' },
  email_verified: { type: Boolean, default: false },
  email_verification_token: { type: String },
  email_verification_expires: { type: Date },
  password_reset_token: { type: String },
  password_reset_expires: { type: Date },
  kyc_status: { type: String, enum: ['not_submitted', 'pending', 'approved', 'rejected'], default: 'not_submitted' },
  avatar: { type: String },
  is_active: { type: Boolean, default: true },
  login_attempts: { type: Number, default: 0 },
  lock_until: { type: Date },
  spending_limit_daily: { type: Number, default: 50000 },
  spending_limit_monthly: { type: Number, default: 500000 },
  refresh_tokens: [{ token: String, expires: Date, created_at: { type: Date, default: Date.now } }],
  corporate_vendor_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

userSchema.index({ email: 1 }, { unique: true });
userSchema.index({ phone: 1 }, { sparse: true });

userSchema.pre('save', async function (next) {
  if (!this.isModified('password_hash')) return next();
  this.password_hash = await bcrypt.hash(this.password_hash, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password_hash);
};

userSchema.methods.isLocked = function () {
  return this.lock_until && this.lock_until > Date.now();
};

module.exports = mongoose.model('User', userSchema);
