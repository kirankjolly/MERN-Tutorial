import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import User from '@/lib/models/User';
import Booking from '@/lib/models/Booking';
import { generateToken, generateRefreshToken } from '@/lib/auth';

export async function POST(request) {
  try {
    await connectDB();

    const { firstName, lastName, email, password, contactNumber, countryCode } =
      await request.json();

    // Validation
    if (!firstName?.trim()) return NextResponse.json({ message: 'First name is required' }, { status: 400 });
    if (!lastName?.trim())  return NextResponse.json({ message: 'Last name is required' }, { status: 400 });
    if (!/^\S+@\S+\.\S+$/.test(email)) return NextResponse.json({ message: 'Please enter a valid email' }, { status: 400 });
    if (!password || password.length < 6) return NextResponse.json({ message: 'Password must be at least 6 characters' }, { status: 400 });
    if (!/^[0-9]{10}$/.test(contactNumber)) return NextResponse.json({ message: 'Contact number must be 10 digits' }, { status: 400 });

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ message: 'User already exists with this email' }, { status: 400 });
    }

    // Create new user
    const user = await User.create({
      firstName,
      lastName,
      email,
      password,
      contactNumber,
      countryCode: countryCode || '+91'
    });

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);

    // Check if user has any bookings
    const booking = await Booking.findOne({ userId: user._id });
    const hasBookings = booking && booking.slots && booking.slots.length > 0;

    return NextResponse.json({
      message: 'User registered successfully',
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
    }, { status: 201 });

  } catch (error) {
    console.error('Signup error:', error);
    return NextResponse.json({ message: 'Server error during registration' }, { status: 500 });
  }
}
