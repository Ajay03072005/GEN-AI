const mongoose = require('mongoose');

const historySchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'User ID is required'],
    index: true,
  },
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: [true, 'Document ID is required'],
    index: true,
  },
  sessionId: {
    type: String,
    required: [true, 'Session ID is required'],
    index: true,
  },
  query: {
    type: String,
    required: [true, 'Query is required'],
    trim: true,
    maxlength: [1000, 'Query cannot exceed 1000 characters'],
  },
  queryType: {
    type: String,
    enum: ['question', 'clarification', 'comparison', 'analysis', 'summary', 'risk_assessment'],
    default: 'question',
  },
  response: {
    type: String,
    required: [true, 'Response is required'],
    trim: true,
  },
  responseType: {
    type: String,
    enum: ['answer', 'clause_explanation', 'risk_analysis', 'negotiation_advice', 'summary', 'error'],
    default: 'answer',
  },
  context: {
    relevantClauses: [{
      clauseId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Clause',
      },
      relevanceScore: {
        type: Number,
        min: 0,
        max: 1,
        default: 0,
      },
      citedInResponse: {
        type: Boolean,
        default: false,
      },
    }],
    searchTerms: [{
      type: String,
      trim: true,
    }],
    documentSection: {
      startPage: {
        type: Number,
        min: 1,
      },
      endPage: {
        type: Number,
        min: 1,
      },
      startLine: {
        type: Number,
        min: 1,
      },
      endLine: {
        type: Number,
        min: 1,
      },
    },
  },
  aiModel: {
    provider: {
      type: String,
      enum: ['vertex-ai', 'openai', 'anthropic'],
      default: 'vertex-ai',
    },
    model: {
      type: String,
      default: 'text-bison@001',
    },
    temperature: {
      type: Number,
      min: 0,
      max: 2,
      default: 0.3,
    },
    maxTokens: {
      type: Number,
      default: 1024,
    },
    responseTime: {
      type: Number, // in milliseconds
      default: 0,
    },
    tokensUsed: {
      input: {
        type: Number,
        default: 0,
      },
      output: {
        type: Number,
        default: 0,
      },
      total: {
        type: Number,
        default: 0,
      },
    },
    cost: {
      type: Number, // in USD
      default: 0,
    },
  },
  userFeedback: {
    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    helpful: {
      type: Boolean,
      default: null,
    },
    accurate: {
      type: Boolean,
      default: null,
    },
    comments: {
      type: String,
      default: '',
      maxlength: [500, 'Comments cannot exceed 500 characters'],
    },
    reportedIssue: {
      type: String,
      enum: ['inaccurate', 'irrelevant', 'inappropriate', 'outdated', 'other'],
      default: null,
    },
    feedbackDate: {
      type: Date,
      default: null,
    },
  },
  metadata: {
    userLocation: {
      country: String,
      region: String,
      timezone: String,
    },
    deviceInfo: {
      type: String,
      default: '',
    },
    browserInfo: {
      type: String,
      default: '',
    },
    referrer: {
      type: String,
      default: '',
    },
  },
  status: {
    type: String,
    enum: ['completed', 'failed', 'pending', 'processing'],
    default: 'completed',
  },
  errorInfo: {
    errorCode: {
      type: String,
      default: null,
    },
    errorMessage: {
      type: String,
      default: null,
    },
    retryCount: {
      type: Number,
      default: 0,
      max: 3,
    },
  },
  isArchived: {
    type: Boolean,
    default: false,
  },
  isStarred: {
    type: Boolean,
    default: false,
  },
  tags: [{
    type: String,
    trim: true,
    maxlength: [30, 'Tag cannot exceed 30 characters'],
  }],
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
historySchema.index({ userId: 1, createdAt: -1 });
historySchema.index({ documentId: 1, createdAt: -1 });
historySchema.index({ sessionId: 1, createdAt: 1 });
historySchema.index({ queryType: 1 });
historySchema.index({ responseType: 1 });
historySchema.index({ status: 1 });
historySchema.index({ isArchived: 1 });
historySchema.index({ isStarred: 1 });
historySchema.index({ 'userFeedback.rating': 1 });

// Text search index
historySchema.index({
  query: 'text',
  response: 'text',
  'context.searchTerms': 'text',
});

// Virtual for response word count
historySchema.virtual('responseWordCount').get(function() {
  return this.response.split(/\s+/).filter(word => word.length > 0).length;
});

// Virtual for query length category
historySchema.virtual('queryLength').get(function() {
  const length = this.query.length;
  if (length < 50) return 'short';
  if (length < 200) return 'medium';
  return 'long';
});

// Virtual for conversation thread (based on sessionId)
historySchema.virtual('conversationThread', {
  ref: 'History',
  localField: 'sessionId',
  foreignField: 'sessionId',
});

// Virtual for total cost in cents (for easier calculations)
historySchema.virtual('costInCents').get(function() {
  return Math.round(this.aiModel.cost * 100);
});

// Pre-save middleware to calculate total tokens
historySchema.pre('save', function(next) {
  if (this.aiModel.tokensUsed.input && this.aiModel.tokensUsed.output) {
    this.aiModel.tokensUsed.total = this.aiModel.tokensUsed.input + this.aiModel.tokensUsed.output;
  }
  next();
});

// Pre-save middleware to validate document section
historySchema.pre('save', function(next) {
  const section = this.context.documentSection;
  if (section.startPage && section.endPage && section.endPage < section.startPage) {
    return next(new Error('End page must be greater than or equal to start page'));
  }
  if (section.startLine && section.endLine && section.endLine < section.startLine) {
    return next(new Error('End line must be greater than or equal to start line'));
  }
  next();
});

// Instance method to update feedback
historySchema.methods.updateFeedback = function(feedback) {
  this.userFeedback = {
    ...this.userFeedback,
    ...feedback,
    feedbackDate: new Date(),
  };
  return this.save();
};

// Instance method to mark as starred
historySchema.methods.toggleStar = function() {
  this.isStarred = !this.isStarred;
  return this.save();
};

// Instance method to archive
historySchema.methods.archive = function() {
  this.isArchived = true;
  return this.save();
};

// Instance method to get conversation context
historySchema.methods.getConversationContext = async function(limit = 5) {
  return this.constructor.find({
    sessionId: this.sessionId,
    createdAt: { $lt: this.createdAt },
  })
  .sort({ createdAt: -1 })
  .limit(limit)
  .populate('context.relevantClauses.clauseId');
};

// Instance method to check if response was helpful
historySchema.methods.wasHelpful = function() {
  return this.userFeedback.helpful === true && 
         (this.userFeedback.rating === null || this.userFeedback.rating >= 3);
};

// Static method to find user's chat history with pagination
historySchema.statics.findUserHistoryPaginated = function(userId, page = 1, limit = 20, filters = {}) {
  const skip = (page - 1) * limit;
  
  const query = { 
    userId, 
    isArchived: false,
    ...filters 
  };
  
  return this.find(query)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('documentId', 'filename documentType')
    .populate('context.relevantClauses.clauseId', 'clauseType overallRiskLevel');
};

// Static method to get user's conversation sessions
historySchema.statics.getUserSessions = function(userId, documentId = null) {
  const matchStage = documentId 
    ? { userId: mongoose.Types.ObjectId(userId), documentId: mongoose.Types.ObjectId(documentId) }
    : { userId: mongoose.Types.ObjectId(userId) };

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: '$sessionId',
        lastActivity: { $max: '$createdAt' },
        messageCount: { $sum: 1 },
        documentId: { $first: '$documentId' },
        firstQuery: { $first: '$query' },
        avgRating: { $avg: '$userFeedback.rating' },
        totalCost: { $sum: '$aiModel.cost' },
      }
    },
    { $sort: { lastActivity: -1 } },
    {
      $lookup: {
        from: 'documents',
        localField: 'documentId',
        foreignField: '_id',
        as: 'document',
      }
    },
    {
      $addFields: {
        document: { $arrayElemAt: ['$document', 0] },
      }
    }
  ]);
};

// Static method to get analytics for user
historySchema.statics.getUserAnalytics = function(userId, startDate, endDate) {
  const matchStage = {
    userId: mongoose.Types.ObjectId(userId),
    createdAt: { $gte: startDate, $lte: endDate },
  };

  return this.aggregate([
    { $match: matchStage },
    {
      $group: {
        _id: null,
        totalQueries: { $sum: 1 },
        uniqueSessions: { $addToSet: '$sessionId' },
        uniqueDocuments: { $addToSet: '$documentId' },
        queryTypes: { $push: '$queryType' },
        responseTypes: { $push: '$responseType' },
        totalTokensUsed: { $sum: '$aiModel.tokensUsed.total' },
        totalCost: { $sum: '$aiModel.cost' },
        avgResponseTime: { $avg: '$aiModel.responseTime' },
        avgRating: { $avg: '$userFeedback.rating' },
        helpfulCount: {
          $sum: { $cond: [{ $eq: ['$userFeedback.helpful', true] }, 1, 0] }
        },
        starredCount: {
          $sum: { $cond: [{ $eq: ['$isStarred', true] }, 1, 0] }
        },
      }
    },
    {
      $addFields: {
        uniqueSessionCount: { $size: '$uniqueSessions' },
        uniqueDocumentCount: { $size: '$uniqueDocuments' },
        helpfulPercentage: {
          $multiply: [
            { $divide: ['$helpfulCount', '$totalQueries'] },
            100
          ]
        },
      }
    }
  ]);
};

// Static method to find popular queries
historySchema.statics.getPopularQueries = function(limit = 10, timeframe = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - timeframe);

  return this.aggregate([
    { $match: { createdAt: { $gte: startDate } } },
    {
      $group: {
        _id: { $toLower: '$query' },
        count: { $sum: 1 },
        avgRating: { $avg: '$userFeedback.rating' },
        queryType: { $first: '$queryType' },
        lastAsked: { $max: '$createdAt' },
      }
    },
    { $sort: { count: -1 } },
    { $limit: limit }
  ]);
};

// Static method to export user data (GDPR compliance)
historySchema.statics.exportUserData = function(userId) {
  return this.find({ userId })
    .sort({ createdAt: -1 })
    .populate('documentId', 'filename originalName')
    .populate('context.relevantClauses.clauseId')
    .lean();
};

module.exports = mongoose.model('History', historySchema);