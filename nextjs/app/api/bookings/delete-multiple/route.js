import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken } from '@/lib/auth';
import Booking from '@/lib/models/Booking';

export async function DELETE(request) {
  try {
    await connectDB();
    const user = await verifyToken(request);

    const { dates } = await request.json();

    if (!Array.isArray(dates) || dates.length === 0) {
      return NextResponse.json({ message: 'Dates array is required' }, { status: 400 });
    }

    const booking = await Booking.findOne({ userId: user._id });

    if (!booking) {
      return NextResponse.json({ message: 'No bookings found' }, { status: 404 });
    }

    const datesToDelete = new Set(
      dates.map(d => new Date(d).toISOString().split('T')[0])
    );

    booking.slots = booking.slots.filter(slot => {
      const slotDate = new Date(slot.date).toISOString().split('T')[0];
      return !datesToDelete.has(slotDate);
    });

    await booking.save();

    return NextResponse.json({
      success: true,
      message: 'Slots deleted successfully',
      slots: booking.slots
    });

  } catch (error) {
    console.error('Delete multiple bookings error:', error);
    return NextResponse.json({ message: error.message || 'Error deleting slots' }, { status: error.status || 500 });
  }
}
