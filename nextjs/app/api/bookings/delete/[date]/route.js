import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken } from '@/lib/auth';
import Booking from '@/lib/models/Booking';

export async function DELETE(request, { params }) {
  try {
    await connectDB();
    const user = await verifyToken(request);

    const { date } = params;
    const dateToDelete = new Date(date).toISOString().split('T')[0];

    const booking = await Booking.findOne({ userId: user._id });

    if (!booking) {
      return NextResponse.json({ message: 'No bookings found' }, { status: 404 });
    }

    booking.slots = booking.slots.filter(slot => {
      const slotDate = new Date(slot.date).toISOString().split('T')[0];
      return slotDate !== dateToDelete;
    });

    await booking.save();

    return NextResponse.json({
      success: true,
      message: 'Slot deleted successfully',
      slots: booking.slots
    });

  } catch (error) {
    console.error('Delete booking error:', error);
    return NextResponse.json({ message: error.message || 'Error deleting slot' }, { status: error.status || 500 });
  }
}
