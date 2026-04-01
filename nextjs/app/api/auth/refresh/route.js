import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/mongodb';
import RefreshToken from '@/lib/models/RefreshToken';
import { generateToken, generateRefreshToken } from '@/lib/auth';

export async function POST(request) {
  const { refreshToken } = await request.json();

  if (!refreshToken) {
    return NextResponse.json({ message: 'Refresh token required' }, { status: 401 });
  }

  try {
    await connectDB();

    // Find token in DB
    const stored = await RefreshToken.findOne({ token: refreshToken });

    if (!stored || stored.expiresAt < new Date()) {
      // Remove expired token if found
      if (stored) await RefreshToken.deleteOne({ _id: stored._id });
      return NextResponse.json({ message: 'Invalid or expired refresh token' }, { status: 403 });
    }

    // Rotate: delete old, issue new refresh token
    await RefreshToken.deleteOne({ _id: stored._id });
    const newRefreshToken = await generateRefreshToken(stored.userId);
    const newAccessToken = generateToken(stored.userId);

    return NextResponse.json({
      token: newAccessToken,
      refreshToken: newRefreshToken
    });

  } catch (error) {
    console.error('Refresh error:', error);
    return NextResponse.json({ message: 'Server error during token refresh' }, { status: 500 });
  }
}
