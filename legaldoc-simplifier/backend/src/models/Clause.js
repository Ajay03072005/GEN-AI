const mongoose = require('mongoose');

const clauseSchema = new mongoose.Schema({
  documentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Document',
    required: [true, 'Document ID is required'],
    index: true,
  },
  originalText: {
    type: String,
    required: [true, 'Original clause text is required'],
    trim: true,
  },
  plainSummary: {
    type: String,
    required: [true, 'Plain language summary is required'],
    trim: true,
  },
  clauseType: {
    type: String,
    enum: [
      'payment', 'termination', 'liability', 'privacy', 'intellectual_property',
      'warranty', 'indemnification', 'force_majeure', 'dispute_resolution',
      'governing_law', 'modification', 'confidentiality', 'non_compete',
      'assignment', 'severability', 'entire_agreement', 'other'
    ],
    default: 'other',
  },
  riskScores: {
    financial: {
      type: Number,
      min: 0,
      max: 100,
      required: [true, 'Financial risk score is required'],
    },
    privacy: {
      type: Number,
      min: 0,
      max: 100,
      required: [true, 'Privacy risk score is required'],
    },
    commitment: {
      type: Number,
      min: 0,
      max: 100,
      required: [true, 'Commitment risk score is required'],
    },
    hiddenFees: {
      type: Number,
      min: 0,
      max: 100,
      required: [true, 'Hidden fees risk score is required'],
    },
    rightsLost: {
      type: Number,
      min: 0,
      max: 100,
      required: [true, 'Rights lost risk score is required'],
    },
  },
  overallRiskLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: [true, 'Overall risk level is required'],
  },
  whatIfScenarios: [{
    scenario: {
      type: String,
      required: [true, 'What-if scenario description is required'],
    },
    impact: {
      type: String,
      required: [true, 'What-if scenario impact is required'],
    },
    likelihood: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
  }],
  negotiationSuggestion: {
    type: String,
    required: [true, 'Negotiation suggestion is required'],
    trim: true,
  },
  alternativeLanguage: {
    type: String,
    default: '',
    trim: true,
  },
  source: {
    startLine: {
      type: Number,
      required: [true, 'Start line number is required'],
      min: 1,
    },
    endLine: {
      type: Number,
      required: [true, 'End line number is required'],
      min: 1,
    },
    startChar: {
      type: Number,
      default: 0,
      min: 0,
    },
    endChar: {
      type: Number,
      default: 0,
      min: 0,
    },
    pageNumber: {
      type: Number,
      default: 1,
      min: 1,
    },
  },
  confidence: {
    type: Number,
    required: [true, 'Confidence score is required'],
    min: 0,
    max: 1,
  },
  keyTerms: [{
    term: {
      type: String,
      required: true,
      trim: true,
    },
    definition: {
      type: String,
      required: true,
      trim: true,
    },
    importance: {
      type: String,
      enum: ['low', 'medium', 'high'],
      default: 'medium',
    },
  }],
  relatedClauses: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Clause',
  }],
  flags: [{
    type: {
      type: String,
      enum: ['ambiguous', 'unfavorable', 'unusual', 'standard', 'favorable'],
      required: true,
    },
    description: {
      type: String,
      required: true,
    },
    severity: {
      type: String,
      enum: ['low', 'medium', 'high', 'critical'],
      default: 'medium',
    },
  }],
  aiAnalysis: {
    model: {
      type: String,
      default: 'vertex-ai-text-bison',
    },
    prompt: {
      type: String,
      default: '',
    },
    responseTime: {
      type: Number, // in milliseconds
      default: 0,
    },
    tokensUsed: {
      type: Number,
      default: 0,
    },
    processingDate: {
      type: Date,
      default: Date.now,
    },
  },
  userFeedback: {
    helpful: {
      type: Boolean,
      default: null,
    },
    accuracy: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },
    comments: {
      type: String,
      default: '',
    },
    reportedAt: {
      type: Date,
      default: null,
    },
  },
  isActive: {
    type: Boolean,
    default: true,
  },
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true },
});

// Indexes
clauseSchema.index({ documentId: 1, 'source.startLine': 1 });
clauseSchema.index({ clauseType: 1 });
clauseSchema.index({ overallRiskLevel: 1 });
clauseSchema.index({ confidence: -1 });
clauseSchema.index({ 'riskScores.financial': -1 });
clauseSchema.index({ 'riskScores.privacy': -1 });
clauseSchema.index({ isActive: 1 });

// Virtual for overall risk score (calculated from individual risk scores)
clauseSchema.virtual('overallRiskScore').get(function() {
  const scores = this.riskScores;
  const weights = {
    financial: 0.25,
    privacy: 0.20,
    commitment: 0.20,
    hiddenFees: 0.15,
    rightsLost: 0.20,
  };
  
  return Math.round(
    scores.financial * weights.financial +
    scores.privacy * weights.privacy +
    scores.commitment * weights.commitment +
    scores.hiddenFees * weights.hiddenFees +
    scores.rightsLost * weights.rightsLost
  );
});

// Virtual for source reference
clauseSchema.virtual('sourceReference').get(function() {
  if (this.source.startLine === this.source.endLine) {
    return `line ${this.source.startLine}`;
  }
  return `lines ${this.source.startLine}-${this.source.endLine}`;
});

// Virtual for clause length
clauseSchema.virtual('clauseLength').get(function() {
  return this.originalText.length;
});

// Virtual for word count
clauseSchema.virtual('wordCount').get(function() {
  return this.originalText.split(/\s+/).filter(word => word.length > 0).length;
});

// Pre-save middleware to calculate overall risk level
clauseSchema.pre('save', function(next) {
  const overallScore = this.overallRiskScore;
  
  if (overallScore >= 80) {
    this.overallRiskLevel = 'critical';
  } else if (overallScore >= 60) {
    this.overallRiskLevel = 'high';
  } else if (overallScore >= 40) {
    this.overallRiskLevel = 'medium';
  } else {
    this.overallRiskLevel = 'low';
  }
  
  next();
});

// Pre-save middleware to validate source line numbers
clauseSchema.pre('save', function(next) {
  if (this.source.endLine < this.source.startLine) {
    return next(new Error('End line must be greater than or equal to start line'));
  }
  
  if (this.source.endChar < this.source.startChar && this.source.startLine === this.source.endLine) {
    return next(new Error('End character must be greater than or equal to start character on the same line'));
  }
  
  next();
});

// Instance method to update user feedback
clauseSchema.methods.updateFeedback = function(feedback) {
  this.userFeedback = {
    ...this.userFeedback,
    ...feedback,
    reportedAt: new Date(),
  };
  return this.save();
};

// Instance method to add a flag
clauseSchema.methods.addFlag = function(flag) {
  this.flags.push(flag);
  return this.save();
};

// Instance method to remove a flag
clauseSchema.methods.removeFlag = function(flagType) {
  this.flags = this.flags.filter(flag => flag.type !== flagType);
  return this.save();
};

// Instance method to get risk category
clauseSchema.methods.getPrimaryRiskCategory = function() {
  const scores = this.riskScores;
  const categories = Object.keys(scores);
  
  return categories.reduce((highest, category) => 
    scores[category] > scores[highest] ? category : highest
  );
};

// Instance method to check if clause needs attention
clauseSchema.methods.needsAttention = function() {
  return this.overallRiskLevel === 'high' || 
         this.overallRiskLevel === 'critical' ||
         this.confidence < 0.7 ||
         this.flags.some(flag => flag.severity === 'high' || flag.severity === 'critical');
};

// Static method to find clauses by document with risk filtering
clauseSchema.statics.findByDocumentWithRisk = function(documentId, minRiskLevel = 'low') {
  const riskOrder = { low: 0, medium: 1, high: 2, critical: 3 };
  const minRiskValue = riskOrder[minRiskLevel];
  
  return this.find({ 
    documentId, 
    isActive: true,
    $expr: {
      $gte: [
        { $indexOfArray: [Object.keys(riskOrder), '$overallRiskLevel'] },
        minRiskValue
      ]
    }
  }).sort({ 'source.startLine': 1 });
};

// Static method to get clause statistics for document
clauseSchema.statics.getDocumentStats = function(documentId) {
  return this.aggregate([
    { $match: { documentId: mongoose.Types.ObjectId(documentId), isActive: true } },
    {
      $group: {
        _id: null,
        totalClauses: { $sum: 1 },
        averageConfidence: { $avg: '$confidence' },
        riskDistribution: {
          $push: '$overallRiskLevel'
        },
        averageRiskScores: {
          $first: {
            financial: { $avg: '$riskScores.financial' },
            privacy: { $avg: '$riskScores.privacy' },
            commitment: { $avg: '$riskScores.commitment' },
            hiddenFees: { $avg: '$riskScores.hiddenFees' },
            rightsLost: { $avg: '$riskScores.rightsLost' },
          }
        },
        clauseTypes: { $push: '$clauseType' },
      }
    },
    {
      $addFields: {
        riskCounts: {
          low: {
            $size: {
              $filter: {
                input: '$riskDistribution',
                cond: { $eq: ['$$this', 'low'] }
              }
            }
          },
          medium: {
            $size: {
              $filter: {
                input: '$riskDistribution',
                cond: { $eq: ['$$this', 'medium'] }
              }
            }
          },
          high: {
            $size: {
              $filter: {
                input: '$riskDistribution',
                cond: { $eq: ['$$this', 'high'] }
              }
            }
          },
          critical: {
            $size: {
              $filter: {
                input: '$riskDistribution',
                cond: { $eq: ['$$this', 'critical'] }
              }
            }
          },
        }
      }
    }
  ]);
};

// Static method to find similar clauses
clauseSchema.statics.findSimilar = function(clauseId, similarity = 0.8) {
  // This would integrate with vector similarity search in production
  // For now, return clauses of the same type from different documents
  return this.findById(clauseId)
    .then(clause => {
      if (!clause) return [];
      
      return this.find({
        _id: { $ne: clauseId },
        clauseType: clause.clauseType,
        isActive: true,
      })
      .limit(5)
      .populate('documentId', 'filename documentType');
    });
};

module.exports = mongoose.model('Clause', clauseSchema);