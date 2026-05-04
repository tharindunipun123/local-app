const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema({
  group_id: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatGroup', required: true },
  sender_id: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true, maxlength: 2000 },
  type: { type: String, enum: ['text', 'image', 'system'], default: 'text' },
  read_by: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  is_reported: { type: Boolean, default: false },
  reported_by: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

chatMessageSchema.index({ group_id: 1, created_at: -1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
