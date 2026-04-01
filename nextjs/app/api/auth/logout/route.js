import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import RefreshToken from '@/lib/models/RefreshToken';

export async function POST(request) {
  try {
    const { refreshToken } = await request.json();

    if (refreshToken) {
      await connectDB();
      await RefreshToken.deleteOne({ token: refreshToken });
    }

    return NextResponse.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ message: 'Logged out successfully' });
  }
}
