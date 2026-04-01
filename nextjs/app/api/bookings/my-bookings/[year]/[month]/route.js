import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken } from '@/lib/auth';
import Booking from '@/lib/models/Booking';

export async function GET(request, { params }) {
  try {
    await connectDB();
    const user = await verifyToken(request);

    const { year, month } = params;

    const booking = await Booking.findOne({ userId: user._id });

    if (!booking) {
      return NextResponse.json({ success: true, slots: [] });
    }

    const startDate = new Date(year, month - 1, 1);
    const endDate = new Date(year, month, 0, 23, 59, 59);

    const slots = (booking.slots || []).filter(slot => {
      const slotDate = new Date(slot.date);
      return slotDate >= startDate && slotDate <= endDate;
    });

    return NextResponse.json({ success: true, slots });
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: error.status || 500 });
  }
}
