import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import { verifyToken } from '@/lib/auth';
import { getAvailableSlots } from '@/lib/batchScheduler';

export async function GET(request, { params }) {
  try {
    await connectDB();
    await verifyToken(request);

    const { year, month } = params;
    const slots = getAvailableSlots(parseInt(year), parseInt(month));

    return NextResponse.json({ success: true, slots });
  } catch (error) {
    return NextResponse.json({ message: error.message }, { status: error.status || 500 });
  }
}
