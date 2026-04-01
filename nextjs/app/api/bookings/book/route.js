import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken } from '@/lib/auth';
import Booking from '@/lib/models/Booking';
import { isValidClassDate } from '@/lib/batchScheduler';

export async function POST(request) {
  try {
    await connectDB();
    const user = await verifyToken(request);

    const { slots } = await request.json();

    // Validation
    if (!Array.isArray(slots)) {
      return NextResponse.json({ message: 'Slots must be an array' }, { status: 400 });
    }

    for (const slot of slots) {
      if (!slot.date) return NextResponse.json({ message: 'Date is required for each slot' }, { status: 400 });
      if (!slot.day || slot.day < 1 || slot.day > 7) return NextResponse.json({ message: 'Day must be between 1 and 7' }, { status: 400 });
      if (!slot.topic) return NextResponse.json({ message: 'Topic is required for each slot' }, { status: 400 });
      if (!slot.batch || slot.batch < 1 || slot.batch > 3) return NextResponse.json({ message: 'Batch must be between 1 and 3' }, { status: 400 });
    }

    // Validate each slot date
    for (const slot of slots) {
      const slotDate = new Date(slot.date);
      const month = slotDate.getMonth() + 1;
      const year = slotDate.getFullYear();

      if (!isValidClassDate(slot.date, year, month)) {
        return NextResponse.json({ message: `Invalid class date: ${slot.date}` }, { status: 400 });
      }
    }

    // Find or create booking document
    let booking = await Booking.findOne({ userId: user._id });

    if (!booking) {
      booking = new Booking({ userId: user._id, slots: [] });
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
      return NextResponse.json({ message: 'All selected slots are already booked' }, { status: 400 });
    }

    booking.slots.push(...newSlots);
    await booking.save();

    return NextResponse.json({
      success: true,
      message: 'Slots booked successfully',
      slots: booking.slots
    });

  } catch (error) {
    console.error('Booking error:', error);
    return NextResponse.json({ message: error.message || 'Error booking slots' }, { status: error.status || 500 });
  }
}
