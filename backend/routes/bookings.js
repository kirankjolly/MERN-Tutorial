import express from 'express';
import { body, validationResult } from 'express-validator';
import Booking from '../models/Booking.js';
import { protect } from '../middleware/auth.js';
import { getAvailableSlots, isValidClassDate } from '../utils/batchScheduler.js';

const router = express.Router();

// @route   GET /api/bookings/slots/:year/:month
// @desc    Get available slots for a specific month
// @access  Private
router.get('/slots/:year/:month', protect, async (req, res) => {
  try {
    const { year, month } = req.params;
    const slots = getAvailableSlots(parseInt(year), parseInt(month));
    res.json({
      success: true,
      slots
    });

  } catch (error) {
    console.error('Get slots error:', error);
    res.status(500).json({ message: 'Error fetching available slots' });
  }
});

// @route   GET /api/bookings/my-bookings/:year?/:month?
// @desc    Get user's bookings (optionally filtered by month)
// @access  Private
router.get('/my-bookings/:year?/:month?', protect, async (req, res) => {
  try {
    const { year, month } = req.params;

    let booking = await Booking.findOne({ userId: req.user._id });

    if (!booking) {
      // Return empty slots if no bookings found
      return res.json({
        success: true,
        slots: []
      });
    }

    let slots = booking.slots || [];

    // If year and month are provided, filter by month
    if (year && month) {
      const startDate = new Date(year, month - 1, 1); // First day of month
      const endDate = new Date(year, month, 0, 23, 59, 59); // Last day of month

      slots = slots.filter(slot => {
        const slotDate = new Date(slot.date);
        return slotDate >= startDate && slotDate <= endDate;
      });
    }

    res.json({
      success: true,
      slots: slots
    });

  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({ message: 'Error fetching bookings' });
  }
});

// @route   POST /api/bookings/book
// @desc    Book new slots
// @access  Private
router.post('/book', [
  body('slots').isArray().withMessage('Slots must be an array'),
  body('slots.*.date').notEmpty().withMessage('Date is required'),
  body('slots.*.day').isInt({ min: 1, max: 7 }).withMessage('Day must be between 1 and 7'),
  body('slots.*.topic').notEmpty().withMessage('Topic is required'),
  body('slots.*.batch').isInt({ min: 1, max: 3 }).withMessage('Batch must be between 1 and 3'),
], protect, async (req, res) => {
  try {
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { slots } = req.body;

    // Validate each slot date
    for (const slot of slots) {
      const slotDate = new Date(slot.date);
      const month = slotDate.getMonth() + 1;
      const year = slotDate.getFullYear();

      if (!isValidClassDate(slot.date, year, month)) {
        return res.status(400).json({
          message: `Invalid class date: ${slot.date}`
        });
      }
    }

    // Find or create booking document
    let booking = await Booking.findOne({ userId: req.user._id });

    if (!booking) {
      booking = new Booking({
        userId: req.user._id,
        slots: []
      });
    }

    // Add new slots (avoid duplicates)
    const existingDates = new Set(
      booking.slots.map(s => new Date(s.date).toISOString().split('T')[0])
    );

    const newSlots = slots.filter(slot => {
      const dateStr = new Date(slot.date).toISOString().split('T')[0];
      return !existingDates.has(dateStr);
    });

    if (newSlots.length === 0) {
      return res.status(400).json({
        message: 'All selected slots are already booked'
      });
    }

    booking.slots.push(...newSlots);
    await booking.save();

    res.json({
      success: true,
      message: 'Slots booked successfully',
      slots: booking.slots
    });

  } catch (error) {
    console.error('Booking error:', error);
    res.status(500).json({ message: 'Error booking slots' });
  }
});

// @route   DELETE /api/bookings/delete/:date
// @desc    Delete a booked slot
// @access  Private
router.delete('/delete/:date', protect, async (req, res) => {
  try {
    const { date } = req.params;
    const dateToDelete = new Date(date).toISOString().split('T')[0];

    const booking = await Booking.findOne({ userId: req.user._id });

    if (!booking) {
      return res.status(404).json({ message: 'No bookings found' });
    }

    // Remove the slot with matching date
    booking.slots = booking.slots.filter(slot => {
      const slotDate = new Date(slot.date).toISOString().split('T')[0];
      return slotDate !== dateToDelete;
    });

    await booking.save();

    res.json({
      success: true,
      message: 'Slot deleted successfully',
      slots: booking.slots
    });

  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({ message: 'Error deleting slot' });
  }
});

// @route   DELETE /api/bookings/delete-multiple
// @desc    Delete multiple booked slots
// @access  Private
router.delete('/delete-multiple', protect, async (req, res) => {
  try {
    const { dates } = req.body;

    if (!Array.isArray(dates) || dates.length === 0) {
      return res.status(400).json({ message: 'Dates array is required' });
    }

    const booking = await Booking.findOne({ userId: req.user._id });

    if (!booking) {
      return res.status(404).json({ message: 'No bookings found' });
    }

    // Convert dates to ISO strings for comparison
    const datesToDelete = new Set(
      dates.map(d => new Date(d).toISOString().split('T')[0])
    );

    // Remove slots with matching dates
    booking.slots = booking.slots.filter(slot => {
      const slotDate = new Date(slot.date).toISOString().split('T')[0];
      return !datesToDelete.has(slotDate);
    });

    await booking.save();

    res.json({
      success: true,
      message: 'Slots deleted successfully',
      slots: booking.slots
    });

  } catch (error) {
    console.error('Delete multiple bookings error:', error);
    res.status(500).json({ message: 'Error deleting slots' });
  }
});

export default router;
