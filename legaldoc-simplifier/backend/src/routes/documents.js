const express = require('express');
const multer = require('multer');
const { body, validationResult } = require('express-validator');
const { protect, restrictTo } = require('../middleware/auth');
const Document = require('../models/Document');
const Clause = require('../models/Clause');
const History = require('../models/History');
const CloudStorageService = require('../services/cloudStorage');
const DocumentProcessingService = require('../services/documentProcessing');
const VertexAIService = require('../services/vertexAI');

const router = express.Router();

// Initialize services
const cloudStorage = new CloudStorageService();
const documentProcessor = new DocumentProcessingService();
const vertexAI = new VertexAIService();

// Multer configuration for file uploads
const storage = multer.memoryStorage();
const upload = multer({
  storage: storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = (process.env.ALLOWED_FILE_TYPES || 'pdf,docx,doc,txt,png,jpg,jpeg').split(',');
    const fileExtension = file.originalname.split('.').pop().toLowerCase();
    
    if (allowedTypes.includes(fileExtension)) {
      cb(null, true);
    } else {
      cb(new Error(`File type .${fileExtension} is not allowed. Allowed types: ${allowedTypes.join(', ')}`), false);
    }
  },
});

// Validation middleware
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

// @desc    Upload a document
// @route   POST /api/documents/upload
// @access  Private
router.post('/upload', protect, upload.single('document'), async (req, res, next) => {
  try {
    // Check if user can process more documents
    if (!req.user.canProcessDocument()) {
      return res.status(403).json({
        status: 'fail',
        message: 'Monthly document processing limit reached. Please upgrade your plan.',
      });
    }

    if (!req.file) {
      return res.status(400).json({
        status: 'fail',
        message: 'No file uploaded',
      });
    }

    // Upload to Google Cloud Storage
    const uploadResult = await cloudStorage.uploadFile(
      req.file.buffer,
      req.file.originalname,
      req.file.mimetype,
      `documents/${req.user.id}`
    );

    // Extract text from document
    const extractionResult = await documentProcessor.extractTextWithDocumentAI(
      req.file.buffer,
      req.file.mimetype
    );

    // Create document record
    const document = await Document.create({
      userId: req.user.id,
      filename: uploadResult.fileName,
      originalName: req.file.originalname,
      fileType: req.file.originalname.split('.').pop().toLowerCase(),
      fileSize: req.file.size,
      mimeType: req.file.mimetype,
      cloudStoragePath: uploadResult.filePath,
      cloudStorageUrl: uploadResult.signedUrl,
      status: 'uploaded',
      language: req.body.language || 'en',
      documentType: req.body.documentType || 'other',
      extractedText: extractionResult.extractedText,
      metadata: {
        pageCount: extractionResult.metadata.pageCount,
        wordCount: extractionResult.metadata.wordCount,
        characterCount: extractionResult.metadata.characterCount,
        extractionMethod: extractionResult.method,
        extractionConfidence: extractionResult.confidence,
      },
    });

    // Update user's document count
    req.user.subscription.documentsProcessed += 1;
    await req.user.save();

    res.status(201).json({
      status: 'success',
      message: 'Document uploaded and processed successfully',
      data: { document },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Analyze a document
// @route   POST /api/documents/:id/analyze
// @access  Private
router.post('/:id/analyze', protect, async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({
        status: 'fail',
        message: 'Document not found',
      });
    }

    // Check if user owns the document
    if (document.userId.toString() !== req.user.id) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied',
      });
    }

    if (document.status === 'processing') {
      return res.status(400).json({
        status: 'fail',
        message: 'Document is already being processed',
      });
    }

    if (!document.extractedText) {
      return res.status(400).json({
        status: 'fail',
        message: 'Document text not available for analysis',
      });
    }

    // Start processing
    await document.startProcessing();

    try {
      // Generate summary using Vertex AI
      document.processingStage = 'generating_summary';
      await document.save();

      const summary = await vertexAI.generateSummary(
        document.extractedText,
        document.documentType
      );

      // Split document into clauses
      document.processingStage = 'analyzing_clauses';
      await document.save();

      const clauseTexts = documentProcessor.splitIntoClauses(document.extractedText);
      
      // Analyze clauses
      const analyzedClauses = await vertexAI.analyzeClauses(clauseTexts, document.documentType);

      // Save clauses to database
      const savedClauses = [];
      for (const clauseData of analyzedClauses) {
        const clause = await Clause.create({
          documentId: document._id,
          originalText: clauseData.text,
          plainSummary: clauseData.plainSummary,
          clauseType: clauseData.clauseType,
          riskScores: clauseData.riskScores,
          whatIfScenarios: clauseData.whatIfScenarios,
          negotiationSuggestion: clauseData.negotiationSuggestion,
          alternativeLanguage: clauseData.alternativeLanguage,
          source: {
            startLine: clauseData.startLine,
            endLine: clauseData.endLine,
          },
          confidence: clauseData.confidence,
          keyTerms: clauseData.keyTerms || [],
          flags: clauseData.flags || [],
        });
        savedClauses.push(clause);
      }

      // Update document with analysis results
      document.analysis = {
        summary,
        overallRiskScore: summary.overallRiskScore,
        riskBreakdown: summary.riskBreakdown,
        keyFindings: summary.keyFindings,
        negotiationSuggestions: summary.negotiationSuggestions,
        disclaimer: summary.disclaimer,
      };

      // Complete processing
      await document.completeProcessing();

      res.json({
        status: 'success',
        message: 'Document analysis completed',
        data: { 
          document,
          clauses: savedClauses,
        },
      });

    } catch (analysisError) {
      console.error('Analysis failed:', analysisError);
      await document.markAsFailed(analysisError.message);
      throw analysisError;
    }

  } catch (error) {
    next(error);
  }
});

// @desc    Get document summary
// @route   POST /api/documents/:id/summarize
// @access  Private
router.post('/:id/summarize', protect, async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id).populate('clauses');
    
    if (!document) {
      return res.status(404).json({
        status: 'fail',
        message: 'Document not found',
      });
    }

    if (!document.canUserAccess(req.user.id)) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied',
      });
    }

    // TODO: Generate summary using Vertex AI
    
    res.json({
      status: 'success',
      data: { 
        summary: document.analysis.summary,
        disclaimer: document.analysis.disclaimer,
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Chat with document
// @route   POST /api/documents/:id/chat
// @access  Private
router.post('/:id/chat', protect, [
  body('message')
    .trim()
    .isLength({ min: 1, max: 1000 })
    .withMessage('Message must be between 1 and 1000 characters'),
  
  body('sessionId')
    .optional()
    .isString()
    .withMessage('Session ID must be a string'),
], handleValidationErrors, async (req, res, next) => {
  try {
    const { message, sessionId } = req.body;
    const documentId = req.params.id;
    
    const document = await Document.findById(documentId);
    
    if (!document) {
      return res.status(404).json({
        status: 'fail',
        message: 'Document not found',
      });
    }

    if (!document.canUserAccess(req.user.id)) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied',
      });
    }

    // Generate session ID if not provided
    const currentSessionId = sessionId || `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Get conversation history for context
    const conversationHistory = await History.find({
      sessionId: currentSessionId,
      documentId,
    })
    .sort({ createdAt: 1 })
    .limit(5)
    .select('query response');

    // Generate response using Vertex AI
    const startTime = Date.now();
    const aiResponse = await vertexAI.generateChatResponse(
      message,
      document.extractedText,
      conversationHistory
    );
    const responseTime = Date.now() - startTime;

    // Estimate token usage and cost
    const tokenUsage = vertexAI.estimateTokenUsage(message, aiResponse.response);
    const cost = vertexAI.estimateCost(tokenUsage);

    // Save to history
    const historyEntry = await History.create({
      userId: req.user.id,
      documentId,
      sessionId: currentSessionId,
      query: message,
      response: aiResponse.response,
      queryType: 'question',
      responseType: 'answer',
      context: {
        relevantClauses: [],
        searchTerms: message.split(' ').filter(word => word.length > 3),
      },
      aiModel: {
        provider: 'vertex-ai',
        model: process.env.VERTEX_AI_MODEL || 'text-bison@001',
        responseTime,
        tokensUsed: tokenUsage,
        cost,
      },
    });

    res.json({
      status: 'success',
      data: {
        response: aiResponse.response,
        sessionId: currentSessionId,
        historyId: historyEntry._id,
        confidence: aiResponse.confidence,
        sources: aiResponse.sources,
        disclaimer: "This is not legal advice. Consult a lawyer for confirmation.",
      },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Get user's document history
// @route   GET /api/documents/history
// @access  Private
router.get('/history', protect, async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const documents = await Document.findByUserPaginated(req.user.id, page, limit);
    const total = await Document.countDocuments({ userId: req.user.id });

    res.json({
      status: 'success',
      data: {
        documents,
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

// @desc    Get specific document
// @route   GET /api/documents/:id
// @access  Private
router.get('/:id', protect, async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id).populate('clauses');
    
    if (!document) {
      return res.status(404).json({
        status: 'fail',
        message: 'Document not found',
      });
    }

    if (!document.canUserAccess(req.user.id)) {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied',
      });
    }

    res.json({
      status: 'success',
      data: { document },
    });

  } catch (error) {
    next(error);
  }
});

// @desc    Delete document
// @route   DELETE /api/documents/:id
// @access  Private
router.delete('/:id', protect, async (req, res, next) => {
  try {
    const document = await Document.findById(req.params.id);
    
    if (!document) {
      return res.status(404).json({
        status: 'fail',
        message: 'Document not found',
      });
    }

    if (document.userId.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        status: 'fail',
        message: 'Access denied',
      });
    }

    await document.softDelete();

    res.json({
      status: 'success',
      message: 'Document deleted successfully',
    });

  } catch (error) {
    next(error);
  }
});

module.exports = router;