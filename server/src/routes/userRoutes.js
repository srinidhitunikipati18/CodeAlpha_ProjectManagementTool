const express = require('express');
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const { asyncHandler } = require('../middleware/errorHandler');

const router = express.Router();

router.use(protect);

// GET /api/users?q=...
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = String(req.query.q || '').trim();
    const filter = search
      ? {
          $or: [
            { name: { $regex: search, $options: 'i' } },
            { email: { $regex: search, $options: 'i' } }
          ]
        }
      : {};

    const users = await User.find(filter)
      .select('name email jobTitle avatarColor')
      .sort({ name: 1 })
      .limit(25);

    res.status(200).json({
      success: true,
      users
    });
  })
);

module.exports = router;
