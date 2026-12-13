const express = require('express');
const User = require('../models/User');
const { generateToken, protect } = require('../middleware/auth');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

// POST /api/auth/register
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, jobTitle } = req.body;

    if (!name || String(name).trim().length < 2) {
      throw new AppError('Full name must be at least 2 characters', 400);
    }
    if (!email || !/^\S+@\S+\.\S+$/.test(String(email).trim())) {
      throw new AppError('Please provide a valid email address', 400);
    }
    if (!password || String(password).length < 6) {
      throw new AppError('Password must be at least 6 characters', 400);
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const user = await User.create({
      name: String(name).trim(),
      email: normalizedEmail,
      password: String(password),
      jobTitle: jobTitle ? String(jobTitle).trim() : 'Product Builder'
    });

    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      token,
      user
    });
  })
);

// POST /api/auth/login
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
      throw new AppError('Email and password are required', 400);
    }

    const user = await User.findOne({
      email: String(email).trim().toLowerCase()
    }).select('+password');

    if (!user || !(await user.comparePassword(String(password)))) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = generateToken(user._id);
    const safeUser = user.toJSON();

    res.status(200).json({
      success: true,
      message: 'Logged in successfully',
      token,
      user: safeUser
    });
  })
);

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
});

// GET /api/auth/me
router.get(
  '/me',
  protect,
  asyncHandler(async (req, res) => {
    res.status(200).json({
      success: true,
      user: req.user
    });
  })
);

// PUT /api/auth/profile
router.put(
  '/profile',
  protect,
  asyncHandler(async (req, res) => {
    const { name, jobTitle, bio, avatarColor } = req.body;

    if (name !== undefined) {
      if (String(name).trim().length < 2) {
        throw new AppError('Name must be at least 2 characters', 400);
      }
      req.user.name = String(name).trim();
    }
    if (jobTitle !== undefined) {
      req.user.jobTitle = String(jobTitle).trim();
    }
    if (bio !== undefined) {
      req.user.bio = String(bio).trim();
    }
    if (avatarColor !== undefined) {
      req.user.avatarColor = String(avatarColor).trim();
    }

    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: req.user
    });
  })
);

// PUT /api/auth/settings
router.put(
  '/settings',
  protect,
  asyncHandler(async (req, res) => {
    const { theme, emailNotifications, taskReminders, compactBoard } = req.body;

    if (theme !== undefined) {
      if (!['light', 'dark'].includes(theme)) {
        throw new AppError('Theme must be either light or dark', 400);
      }
      req.user.preferences.theme = theme;
    }
    if (typeof emailNotifications === 'boolean') {
      req.user.preferences.emailNotifications = emailNotifications;
    }
    if (typeof taskReminders === 'boolean') {
      req.user.preferences.taskReminders = taskReminders;
    }
    if (typeof compactBoard === 'boolean') {
      req.user.preferences.compactBoard = compactBoard;
    }

    await req.user.save();

    res.status(200).json({
      success: true,
      message: 'Settings saved successfully',
      user: req.user
    });
  })
);

// PUT /api/auth/password
router.put(
  '/password',
  protect,
  asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      throw new AppError('Current password and new password are required', 400);
    }
    if (String(newPassword).length < 6) {
      throw new AppError('New password must be at least 6 characters', 400);
    }

    const userWithPassword = await User.findById(req.user._id).select('+password');
    const isMatch = await userWithPassword.comparePassword(String(currentPassword));
    if (!isMatch) {
      throw new AppError('Current password is incorrect', 401);
    }

    userWithPassword.password = String(newPassword);
    await userWithPassword.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully'
    });
  })
);

module.exports = router;
