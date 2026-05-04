const mongoose = require('mongoose');

const chatGroupSchema = new mongoose.Schema({
  name: { type: String, required: true },
  type: { type: String, enum: ['event_group', 'direct_message'], required: true },
  event_id: { type: mongoose.Schema.Types.ObjectId, ref: 'Event' },
  members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  is_public: { type: Boolean, default: false },
  is_archived: { type: Boolean, default: false },
  last_message_at: { type: Date },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

chatGroupSchema.index({ event_id: 1 });
chatGroupSchema.index({ members: 1 });

module.exports = mongoose.model('ChatGroup', chatGroupSchema);
