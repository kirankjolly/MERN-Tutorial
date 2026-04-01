import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken } from '@/lib/auth';
import Booking from '@/lib/models/Booking';

export async function GET(request) {
  try {
    await connectDB();
    const user = await verifyToken(request);

    const booking = await Booking.findOne({ userId: user._id });

    if (!booking) {
      return NextResponse.json({ success: true, slots: [] });
    }

    return NextResponse.json({ success: true, slots: booking.slots || [] });
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: error.status || 500 });
  }
}
