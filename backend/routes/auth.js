import express from 'express';
import { body, validationResult } from 'express-validator';
import User from '../models/User.js';
import Booking from '../models/Booking.js';
import RefreshToken from '../models/RefreshToken.js';
import { generateToken, generateRefreshToken, protect } from '../middleware/auth.js';

const router = express.Router();

// @route   POST /api/auth/signup
// @desc    Register a new user
// @access  Public
router.post('/signup', [
  body('firstName').trim().notEmpty().withMessage('First name is required'),
  body('lastName').trim().notEmpty().withMessage('Last name is required'),
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('contactNumber').matches(/^[0-9]{10}$/).withMessage('Contact number must be 10 digits'),
], async (req, res) => {
  try {
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { firstName, lastName, email, password, contactNumber, countryCode } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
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

    res.status(201).json({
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
    });

  } catch (error) {
    console.error('Signup error:', error);
    res.status(500).json({ message: 'Server error during registration' });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', [
  body('email').isEmail().withMessage('Please enter a valid email'),
  body('password').notEmpty().withMessage('Password is required')
], async (req, res) => {
  try {
    // Validate request
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { email, password } = req.body;

    // Find user by email
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // Generate tokens
    const token = generateToken(user._id);
    const refreshToken = await generateRefreshToken(user._id);

    // Check if user has any bookings
    const booking = await Booking.findOne({ userId: user._id });
    const hasBookings = booking && booking.slots && booking.slots.length > 0;
    res.json({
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
    res.status(500).json({ message: 'Server error during login' });
  }
});

// @route   POST /api/auth/refresh
// @desc    Issue new access token using refresh token
// @access  Public
router.post('/refresh', async (req, res) => {
  const { refreshToken } = req.body;

  if (!refreshToken) {
    return res.status(401).json({ message: 'Refresh token required' });
  }

  try {
    // Find token in DB
    const stored = await RefreshToken.findOne({ token: refreshToken });

    if (!stored || stored.expiresAt < new Date()) {
      // Remove expired token if found
      if (stored) await RefreshToken.deleteOne({ _id: stored._id });
      return res.status(403).json({ message: 'Invalid or expired refresh token' });
    }

    // Rotate: delete old, issue new refresh token
    await RefreshToken.deleteOne({ _id: stored._id });
    const newRefreshToken = await generateRefreshToken(stored.userId);
    const newAccessToken = generateToken(stored.userId);

    res.json({
      token: newAccessToken,
      refreshToken: newRefreshToken
    });

  } catch (error) {
    console.error('Refresh error:', error);
    res.status(500).json({ message: 'Server error during token refresh' });
  }
});

// @route   POST /api/auth/logout
// @desc    Revoke refresh token
// @access  Public
router.post('/logout', async (req, res) => {
  const { refreshToken } = req.body;

  if (refreshToken) {
    await RefreshToken.deleteOne({ token: refreshToken });
  }
  res.json({ message: 'Logged out successfully' });
});

// @route   GET /api/auth/me
// @desc    Verify token and return current user
// @access  Private
router.get('/me', protect, (req, res) => {
  res.json({ user: req.user });
});

export default router;
