import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { connectDB } from './mongodb';
import User from './models/User';
import RefreshToken from './models/RefreshToken';

// Generate short-lived access token (15 minutes)
export const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: '15m'
  });
};

// Generate long-lived refresh token and persist it to DB
export const generateRefreshToken = async (userId) => {
  const token = crypto.randomBytes(64).toString('hex');
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  await RefreshToken.create({ userId, token, expiresAt });

  return token;
};

// Replaces the Express `protect` middleware.
// Reads Authorization header from Next.js Request object.
// Returns the user document or throws with a status code.
export async function verifyToken(request) {
  const authHeader = request.headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    const err = new Error('Not authorized, no token');
    err.status = 401;
    throw err;
  }

  try {
    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    await connectDB();
    const user = await User.findById(decoded.id).select('-password');

    if (!user) {
      const err = new Error('User not found');
      err.status = 401;
      throw err;
    }

    return user;
  } catch (error) {
    if (error.status) throw error;
    const err = new Error('Not authorized, token failed');
    err.status = 401;
    throw err;
  }
}
