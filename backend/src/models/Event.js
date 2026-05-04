const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema({
  title: { type: String, required: true, maxlength: 120, trim: true },
  description: { type: String, required: true, maxlength: 2000 },
  category: { type: String, enum: ['musical', 'dansal', 'shramadana', 'cultural', 'sports', 'meetup', 'matrimonial', 'religious', 'other'], required: true },
  event_type: { type: String, enum: ['free', 'paid_inapp', 'paid_external'], required: true },
  location: { type: { type: String, enum: ['Point'], default: 'Point' }, coordinates: { type: [Number], required: true } },
  location_label: { type: String, required: true },
  landmark_ref: { type: mongoose.Schema.Types.ObjectId, ref: 'Landmark' },
  start_datetime: { type: Date, required: true },
  end_datetime: { type: Date, required: true },
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'expired', 'cancelled'], default: 'pending' },
  rejection_reason: { type: String },
  created_by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  ticket_price: { type: Number },
  external_link: { type: String },
  images: [String],
  max_attendees: { type: Number },
  attendees: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  attendee_count: { type: Number, default: 0 },
  tags: [String],
  is_featured: { type: Boolean, default: false },
  chat_enabled: { type: Boolean, default: false },
  views: { type: Number, default: 0 },
}, { timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' } });

eventSchema.index({ location: '2dsphere' });
eventSchema.index({ status: 1, start_datetime: 1 });
eventSchema.index({ category: 1 });
eventSchema.index({ created_by: 1 });

module.exports = mongoose.model('Event', eventSchema);
