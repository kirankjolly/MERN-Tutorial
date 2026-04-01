import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/lib/models/User';
import Booking from '@/lib/models/Booking';
import { generateToken, generateRefreshToken } from '@/lib/auth';

export async function POST(request) {
  try {
    await connectDB();

    const { email, password } = await request.json();

    // Validation
    if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ message: 'Please enter a valid email' }, { status: 400 });
    if (!password) return NextResponse.json({ message: 'Password is required' }, { status: 400 });

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return NextResponse.json({ message: 'Invalid email or password' }, { status: 401 });
    }

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);

    // Check if user has any bookings
    const booking = await Booking.findOne({ userId: user._id });
    const hasBookings = booking && booking.slots && booking.slots.length > 0;

    return NextResponse.json({
      message: 'Login successful',
      token,
      refreshToken,
      hasBookings,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        contactNumber: user.contactNumber
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json({ message: 'Server error during login' }, { status: 500 });
  }
}
