import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  slots: [{
    date: {
      type: Date,
      required: true
    },
    day: {
      type: Number, // 1-7 for Day 1 to Day 7
      required: true,
      min: 1,
      max: 7
    },
    topic: {
      type: String,
      required: true
    },
    batch: {
      type: Number, // 1, 2, or 3 for the three batches
      required: true,
      min: 1,
      max: 3
    },
    month: {
      type: Number, // 1-12
      required: true,
      min: 1,
      max: 12
    },
    year: {
      type: Number,
      required: true
    },
    timeSlot: {
      type: String,
      enum: ['09:00', '18:00'], // Morning and Night slots
      default: '09:00'
    }
  }]
}, {
  timestamps: true
});

// Create compound index to prevent duplicate bookings
bookingSchema.index({ userId: 1, 'slots.date': 1 });

const Booking = mongoose.models.Booking || mongoose.model('Booking', bookingSchema);

export default Booking;
