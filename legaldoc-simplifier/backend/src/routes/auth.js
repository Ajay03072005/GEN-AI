const express = require('express');
const { body, validationResult } = require('express-validator');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const { protect, restrictTo } = require('../middleware/auth');
const { AppError } = require('../middleware/errorHandler');

const router = express.Router();

// Rate limiting for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10, // limit each IP to 10 requests per windowMs
  message: {
    error: 'Too many authentication attempts, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Validation middleware
const signupValidation = [
  body('name')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters')
    .matches(/^[a-zA-Z\s]+$/)
    .withMessage('Name can only contain letters and spaces'),
  
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Password confirmation does not match password');
      }
      return true;
    }),
  
  body('termsAccepted')
    .isBoolean()
    .equals('true')
    .withMessage('You must accept the terms and conditions'),
];

const loginValidation = [
  body('email')
    .trim()
    .isEmail()
    .normalizeEmail()
    .withMessage('Please provide a valid email address'),
  
  body('password')
    .notEmpty()
    .withMessage('Password is required'),
];

const changePasswordValidation = [
  body('currentPassword')
    .notEmpty()
    .withMessage('Current password is required'),
  
  body('newPassword')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
    .withMessage('Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character'),
  
  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.newPassword) {
        throw new Error('Password confirmation does not match new password');
      }
      return true;
    }),
];

// Helper function to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const errorMessages = errors.array().map(error => error.msg);
    return res.status(400).json({
      status: 'fail',
      message: 'Validation failed',
      errors: errorMessages,
    });
  }
  next();
};

// @desc    Register a new user
// @route   POST /api/auth/signup
// @access  Public
router.post('/signup', authLimiter, signupValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { name, email, password, preferences } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({
        status: 'fail',
        message: 'User with this email already exists',
      });
    }

    // Create new user
    const userData = {
      name,
      email,
      password,
      termsAccepted: true,
      termsAcceptedDate: new Date(),
    };

    // Add preferences if provided
    if (preferences) {
      userData.preferences = {
        ...userData.preferences,
        ...preferences,
      };
    }

    const user = await User.create(userData);

    // Generate JWT token
    const token = user.generateAuthToken();

    // Remove password from response
    user.password = undefined;

    res.status(201).json({
      status: 'success',
      message: 'User registered successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          subscription: user.subscription,
          preferences: user.preferences,
          emailVerified: user.emailVerified,
          createdAt: user.createdAt,
        },
        token,
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Authenticate user and get token
// @route   POST /api/auth/login
// @access  Public
router.post('/login', authLimiter, loginValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { email, password } = req.body;

    // Find user and include password field
    const user = await User.findByCredentials(email, password);

    // Update last login
    user.lastLogin = new Date();
    await user.save({ validateBeforeSave: false });

    // Generate JWT token
    const token = user.generateAuthToken();

    // Remove password from response
    user.password = undefined;

    res.json({
      status: 'success',
      message: 'Login successful',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          subscription: user.subscription,
          preferences: user.preferences,
          emailVerified: user.emailVerified,
          lastLogin: user.lastLogin,
        },
        token,
      },
    });

  } catch (error) {
    if (error.message.includes('Invalid email or password') || 
        error.message.includes('Account temporarily locked')) {
      return res.status(401).json({
        status: 'fail',
        message: error.message,
      });
    }
    next(error);
  }
});

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
router.get('/me', protect, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id)
      .populate('documents', 'filename status createdAt analysis.overallRiskScore');

    res.json({
      status: 'success',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          subscription: user.subscription,
          preferences: user.preferences,
          emailVerified: user.emailVerified,
          lastLogin: user.lastLogin,
          createdAt: user.createdAt,
          documentsCount: user.documents?.length || 0,
        },
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Update user profile
// @route   PUT /api/auth/profile
// @access  Private
router.put('/profile', protect, [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters'),
  
  body('preferences.language')
    .optional()
    .isIn(['en', 'es', 'fr', 'de', 'pt', 'it', 'zh', 'ja'])
    .withMessage('Invalid language code'),
  
  body('preferences.notifications.email')
    .optional()
    .isBoolean()
    .withMessage('Email notification preference must be a boolean'),
  
  body('preferences.textToSpeech')
    .optional()
    .isBoolean()
    .withMessage('Text-to-speech preference must be a boolean'),
], handleValidationErrors, async (req, res, next) => {
  try {
    const { name, preferences, avatar } = req.body;
    
    const updateData = {};
    if (name) updateData.name = name;
    if (avatar) updateData.avatar = avatar;
    if (preferences) updateData.preferences = { ...req.user.preferences, ...preferences };

    const user = await User.findByIdAndUpdate(
      req.user.id,
      updateData,
      { new: true, runValidators: true }
    );

    res.json({
      status: 'success',
      message: 'Profile updated successfully',
      data: {
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
          subscription: user.subscription,
          preferences: user.preferences,
          updatedAt: user.updatedAt,
        },
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Change user password
// @route   PUT /api/auth/change-password
// @access  Private
router.put('/change-password', protect, changePasswordValidation, handleValidationErrors, async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user.id).select('+password');

    // Check current password
    const isCurrentPasswordCorrect = await user.correctPassword(currentPassword, user.password);
    if (!isCurrentPasswordCorrect) {
      return res.status(400).json({
        status: 'fail',
        message: 'Current password is incorrect',
      });
    }

    // Update password
    user.password = newPassword;
    user.passwordChangedAt = new Date();
    await user.save();

    // Generate new token
    const token = user.generateAuthToken();

    res.json({
      status: 'success',
      message: 'Password changed successfully',
      data: {
        token,
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Delete user account
// @route   DELETE /api/auth/account
// @access  Private
router.delete('/account', protect, [
  body('password')
    .notEmpty()
    .withMessage('Password is required to delete account'),
  
  body('confirmDeletion')
    .equals('DELETE_MY_ACCOUNT')
    .withMessage('Please type "DELETE_MY_ACCOUNT" to confirm'),
], handleValidationErrors, async (req, res, next) => {
  try {
    const { password } = req.body;

    // Get user with password
    const user = await User.findById(req.user.id).select('+password');

    // Verify password
    const isPasswordCorrect = await user.correctPassword(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(400).json({
        status: 'fail',
        message: 'Password is incorrect',
      });
    }

    // Soft delete user account
    user.active = false;
    user.deletedAt = new Date();
    await user.save();

    // TODO: Archive user's documents and data
    // TODO: Send account deletion confirmation email

    res.json({
      status: 'success',
      message: 'Account deleted successfully',
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Refresh JWT token
// @route   POST /api/auth/refresh
// @access  Private
router.post('/refresh', protect, async (req, res, next) => {
  try {
    // Generate new token
    const token = req.user.generateAuthToken();

    res.json({
      status: 'success',
      message: 'Token refreshed successfully',
      data: {
        token,
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Get user statistics
// @route   GET /api/auth/stats
// @access  Private
router.get('/stats', protect, async (req, res, next) => {
  try {
    const userId = req.user.id;
    
    // Get document statistics
    const Document = require('../models/Document');
    const History = require('../models/History');
    
    const documentStats = await Document.getUserStats(userId);
    const historyStats = await History.getUserAnalytics(
      userId, 
      new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // Last 30 days
      new Date()
    );

    const stats = {
      documents: documentStats[0] || {
        totalDocuments: 0,
        analyzedDocuments: 0,
        averageRiskScore: 0,
        totalFileSize: 0,
      },
      usage: historyStats[0] || {
        totalQueries: 0,
        uniqueSessionCount: 0,
        uniqueDocumentCount: 0,
        totalTokensUsed: 0,
        totalCost: 0,
        avgResponseTime: 0,
        helpfulPercentage: 0,
      },
      subscription: {
        plan: req.user.subscription.plan,
        documentsProcessed: req.user.subscription.documentsProcessed,
        monthlyLimit: req.user.subscription.monthlyLimit,
        canProcessMore: req.user.canProcessDocument(),
        remainingDocuments: req.user.subscription.monthlyLimit === -1 
          ? 'unlimited' 
          : Math.max(0, req.user.subscription.monthlyLimit - req.user.subscription.documentsProcessed),
      },
    };

    res.json({
      status: 'success',
      data: { stats },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Admin only - Get all users
// @route   GET /api/auth/users
// @access  Private/Admin
router.get('/users', protect, restrictTo('admin'), async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    const skip = (page - 1) * limit;

    const users = await User.find({ active: true })
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit);

    const total = await User.countDocuments({ active: true });

    res.json({
      status: 'success',
      data: {
        users,
        pagination: {
          current: page,
          pages: Math.ceil(total / limit),
          total,
          limit,
        },
      },
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;