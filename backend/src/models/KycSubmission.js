const mongoose = require('mongoose');

const kycSubmissionSchema = new mongoose.Schema({
  user_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  nic_number: { type: String, required: true },
  nic_front_url: { type: String, required: true },
  nic_back_url: { type: String, required: true },
  full_legal_name: { type: String, required: true },
  date_of_birth: { type: Date, required: true },
  phone_number: { type: String, required: true },
  phone_verified: { type: Boolean, default: false },
  bank_account_number: { type: String, required: true },
  bank_name: { type: String, required: true },
  address: { type: String, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'resubmit'], default: 'pending' },
  rejection_reason: { type: String },
  reviewed_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  reviewed_at: { type: Date },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

kycSubmissionSchema.index({ user_id: 1 });
kycSubmissionSchema.index({ status: 1 });

module.exports = mongoose.model('KycSubmission', kycSubmissionSchema);
