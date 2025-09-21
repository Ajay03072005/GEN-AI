const express = require('express');
const { protect, restrictTo } = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

// @desc    Get user profile by ID
// @route   GET /api/users/:id
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select('-password');
    
    if (!user) {
      return res.status(404).json({
        status: 'fail',
        message: 'User not found',
      });
    }

    // Users can only see their own profile unless they're admin
    if (req.user.id !== req.params.id && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied',
      });
    }

    res.json({
      status: 'success',
      data: { user },
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;