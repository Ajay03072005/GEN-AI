const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    maxlength: [100, 'Name cannot exceed 100 characters'],
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email address',
    ],
  },
  password: {
    type: String,
    required: [true, 'Password is required'],
    minlength: [8, 'Password must be at least 8 characters long'],
    select: false, // Don't include password in queries by default
  },
  role: {
    type: String,
    enum: ['user', 'admin', 'premium'],
    default: 'user',
  },
  avatar: {
    type: String,
    default: null,
  },
  preferences: {
    language: {
      type: String,
      enum: ['en', 'es', 'fr', 'de', 'pt', 'it', 'zh', 'ja'],
      default: 'en',
    },
    notifications: {
      email: {
        type: Boolean,
        default: true,
      },
      documentAnalysis: {
        type: Boolean,
        default: true,
      },
      riskAlerts: {
        type: Boolean,
        default: true,
      },
    },
    textToSpeech: {
      type: Boolean,
      default: false,
    },
  },
  subscription: {
    plan: {
      type: String,
      enum: ['free', 'basic', 'premium', 'enterprise'],
      default: 'free',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
    },
    documentsProcessed: {
      type: Number,
      default: 0,
    },
    monthlyLimit: {
      type: Number,
      default: 5, // Free tier limit
    },
  },
  active: {
    type: Boolean,
    default: true,
    select: false,
  },
  emailVerified: {
    type: Boolean,
    default: false,
  },
  emailVerificationToken: String,
  passwordResetToken: String,
  passwordResetExpires: Date,
  passwordChangedAt: Date,
  loginAttempts: {
    type: Number,
    default: 0,
  },
  lockUntil: Date,
  lastLogin: Date,
  termsAccepted: {
    type: Boolean,
    default: false,
    required: [true, 'Terms and conditions must be accepted'],
  },
  termsAcceptedDate: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
userSchema.index({ email: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ 'subscription.plan': 1 });

// Virtual for user's documents
userSchema.virtual('documents', {
  ref: 'Document',
  localField: '_id',
  foreignField: 'userId',
});

// Check if account is locked
userSchema.virtual('isLocked').get(function() {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Pre-save middleware to hash password
userSchema.pre('save', async function(next) {
  // Only run if password was modified
  if (!this.isModified('password')) return next();

  // Hash password with cost of 12
  const saltRounds = parseInt(process.env.BCRYPT_ROUNDS) || 12;
  this.password = await bcrypt.hash(this.password, saltRounds);

  // Set passwordChangedAt for existing users
  if (!this.isNew) {
    this.passwordChangedAt = Date.now() - 1000; // Subtract 1 second to ensure token is created after password change
  }

  next();
});

// Pre-save middleware to update subscription limits
userSchema.pre('save', function(next) {
  if (this.isModified('subscription.plan')) {
    switch (this.subscription.plan) {
      case 'free':
        this.subscription.monthlyLimit = 5;
        break;
      case 'basic':
        this.subscription.monthlyLimit = 50;
        break;
      case 'premium':
        this.subscription.monthlyLimit = 200;
        break;
      case 'enterprise':
        this.subscription.monthlyLimit = -1; // Unlimited
        break;
      default:
        this.subscription.monthlyLimit = 5;
    }
  }
  next();
});

// Instance method to check password
userSchema.methods.correctPassword = async function(candidatePassword, userPassword) {
  return await bcrypt.compare(candidatePassword, userPassword);
};

// Instance method to check if password changed after JWT was issued
userSchema.methods.changedPasswordAfter = function(JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(this.passwordChangedAt.getTime() / 1000, 10);
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};

// Instance method to generate JWT token
userSchema.methods.generateAuthToken = function() {
  const payload = {
    id: this._id,
    email: this.email,
    role: this.role,
  };

  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
};

// Instance method to increment login attempts
userSchema.methods.incLoginAttempts = function() {
  // If we have a previous lock that has expired, restart at 1
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({
      $unset: { lockUntil: 1 },
      $set: { loginAttempts: 1 },
    });
  }

  const updates = { $inc: { loginAttempts: 1 } };
  
  // Lock account after 5 failed attempts for 2 hours
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 }; // 2 hours
  }

  return this.updateOne(updates);
};

// Instance method to reset login attempts
userSchema.methods.resetLoginAttempts = function() {
  return this.updateOne({
    $unset: { loginAttempts: 1, lockUntil: 1 },
    $set: { lastLogin: Date.now() },
  });
};

// Instance method to check subscription limits
userSchema.methods.canProcessDocument = function() {
  if (this.subscription.plan === 'enterprise') return true;
  
  const currentMonth = new Date().getMonth();
  const currentYear = new Date().getFullYear();
  
  // Reset monthly counter if it's a new month
  const lastProcessedMonth = this.subscription.lastProcessedMonth;
  if (!lastProcessedMonth || 
      lastProcessedMonth.getMonth() !== currentMonth || 
      lastProcessedMonth.getFullYear() !== currentYear) {
    this.subscription.documentsProcessed = 0;
    this.subscription.lastProcessedMonth = new Date();
  }
  
  return this.subscription.documentsProcessed < this.subscription.monthlyLimit;
};

// Static method to find by credentials
userSchema.statics.findByCredentials = async function(email, password) {
  const user = await this.findOne({ email, active: true }).select('+password');
  
  if (!user) {
    throw new Error('Invalid email or password');
  }

  if (user.isLocked) {
    throw new Error('Account temporarily locked due to too many failed login attempts');
  }

  const isPasswordMatch = await user.correctPassword(password, user.password);
  
  if (!isPasswordMatch) {
    await user.incLoginAttempts();
    throw new Error('Invalid email or password');
  }

  // Reset login attempts on successful login
  if (user.loginAttempts > 0) {
    await user.resetLoginAttempts();
  }

  return user;
};

module.exports = mongoose.model('User', userSchema);