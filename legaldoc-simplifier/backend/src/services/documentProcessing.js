const { DocumentProcessorServiceClient } = require('@google-cloud/documentai');
const pdf = require('pdf-parse');
const mammoth = require('mammoth');
const Tesseract = require('tesseract.js');

class DocumentProcessingService {
  constructor() {
    this.client = new DocumentProcessorServiceClient({
      projectId: process.env.GOOGLE_CLOUD_PROJECT_ID,
      keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
    });
    
    this.projectId = process.env.GOOGLE_CLOUD_PROJECT_ID;
    this.location = process.env.GOOGLE_CLOUD_DOCUMENTAI_LOCATION || 'us';
    this.processorId = process.env.GOOGLE_CLOUD_DOCUMENTAI_PROCESSOR_ID;
  }

  /**
   * Extract text from document using Google Document AI
   * @param {Buffer} fileBuffer - Document file buffer
   * @param {string} mimeType - MIME type of the document
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractTextWithDocumentAI(fileBuffer, mimeType) {
    try {
      if (!this.processorId) {
        throw new Error('Document AI processor ID not configured');
      }

      const name = `projects/${this.projectId}/locations/${this.location}/processors/${this.processorId}`;
      
      const request = {
        name,
        rawDocument: {
          content: fileBuffer,
          mimeType,
        },
      };

      const [result] = await this.client.processDocument(request);
      const { document } = result;

      // Extract text and structure
      const extractedText = document.text || '';
      const pages = document.pages || [];
      const entities = document.entities || [];
      
      // Extract page information
      const pageInfo = pages.map((page, index) => ({
        pageNumber: index + 1,
        width: page.dimension?.width || 0,
        height: page.dimension?.height || 0,
        blocks: page.blocks?.length || 0,
        paragraphs: page.paragraphs?.length || 0,
        lines: page.lines?.length || 0,
        tokens: page.tokens?.length || 0,
      }));

      // Extract detected entities
      const detectedEntities = entities.map(entity => ({
        type: entity.type,
        mentionText: entity.mentionText,
        confidence: entity.confidence,
        textAnchor: entity.textAnchor,
      }));

      // Calculate confidence score
      const confidence = this.calculateConfidence(document);

      return {
        success: true,
        extractedText,
        method: 'document-ai',
        confidence,
        metadata: {
          pageCount: pages.length,
          wordCount: extractedText.split(/\s+/).filter(word => word.length > 0).length,
          characterCount: extractedText.length,
          entities: detectedEntities,
          pages: pageInfo,
          language: document.textStyles?.[0]?.textStyle?.languageCode || 'en',
        },
      };
    } catch (error) {
      console.error('Document AI extraction failed:', error);
      // Fallback to alternative methods
      return this.extractTextFallback(fileBuffer, mimeType);
    }
  }

  /**
   * Fallback text extraction methods
   * @param {Buffer} fileBuffer - Document file buffer
   * @param {string} mimeType - MIME type of the document
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractTextFallback(fileBuffer, mimeType) {
    try {
      let result;

      switch (mimeType) {
        case 'application/pdf':
          result = await this.extractFromPDF(fileBuffer);
          break;
        case 'application/vnd.openxmlformats-officedocument.wordprocessingml.document':
        case 'application/msword':
          result = await this.extractFromDocx(fileBuffer);
          break;
        case 'text/plain':
          result = await this.extractFromText(fileBuffer);
          break;
        case 'image/png':
        case 'image/jpeg':
        case 'image/jpg':
          result = await this.extractFromImage(fileBuffer);
          break;
        default:
          throw new Error(`Unsupported file type: ${mimeType}`);
      }

      return result;
    } catch (error) {
      throw new Error(`Text extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract text from PDF using pdf-parse
   * @param {Buffer} fileBuffer - PDF file buffer
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractFromPDF(fileBuffer) {
    try {
      const data = await pdf(fileBuffer);
      
      return {
        success: true,
        extractedText: data.text,
        method: 'pdf-parse',
        confidence: 0.9,
        metadata: {
          pageCount: data.numpages,
          wordCount: data.text.split(/\s+/).filter(word => word.length > 0).length,
          characterCount: data.text.length,
          info: data.info,
          version: data.version,
        },
      };
    } catch (error) {
      throw new Error(`PDF extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract text from DOCX using mammoth
   * @param {Buffer} fileBuffer - DOCX file buffer
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractFromDocx(fileBuffer) {
    try {
      const result = await mammoth.extractRawText({ buffer: fileBuffer });
      
      return {
        success: true,
        extractedText: result.value,
        method: 'docx-parse',
        confidence: 0.95,
        metadata: {
          pageCount: 1, // DOCX doesn't have clear page breaks
          wordCount: result.value.split(/\s+/).filter(word => word.length > 0).length,
          characterCount: result.value.length,
          messages: result.messages,
        },
      };
    } catch (error) {
      throw new Error(`DOCX extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract text from plain text file
   * @param {Buffer} fileBuffer - Text file buffer
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractFromText(fileBuffer) {
    try {
      const text = fileBuffer.toString('utf8');
      
      return {
        success: true,
        extractedText: text,
        method: 'direct-read',
        confidence: 1.0,
        metadata: {
          pageCount: 1,
          wordCount: text.split(/\s+/).filter(word => word.length > 0).length,
          characterCount: text.length,
          encoding: 'utf8',
        },
      };
    } catch (error) {
      throw new Error(`Text extraction failed: ${error.message}`);
    }
  }

  /**
   * Extract text from image using OCR (Tesseract.js)
   * @param {Buffer} fileBuffer - Image file buffer
   * @returns {Promise<Object>} Extracted text and metadata
   */
  async extractFromImage(fileBuffer) {
    try {
      const { data } = await Tesseract.recognize(fileBuffer, 'eng', {
        logger: m => console.log(m), // Optional logging
      });
      
      return {
        success: true,
        extractedText: data.text,
        method: 'ocr',
        confidence: data.confidence / 100, // Convert to 0-1 scale
        metadata: {
          pageCount: 1,
          wordCount: data.words?.length || 0,
          characterCount: data.text.length,
          ocrConfidence: data.confidence,
          words: data.words?.map(word => ({
            text: word.text,
            confidence: word.confidence,
            bbox: word.bbox,
          })) || [],
        },
      };
    } catch (error) {
      throw new Error(`OCR extraction failed: ${error.message}`);
    }
  }

  /**
   * Calculate overall confidence score from Document AI result
   * @param {Object} document - Document AI document object
   * @returns {number} Confidence score between 0 and 1
   */
  calculateConfidence(document) {
    try {
      const pages = document.pages || [];
      if (pages.length === 0) return 0.5;

      let totalConfidence = 0;
      let tokenCount = 0;

      pages.forEach(page => {
        const tokens = page.tokens || [];
        tokens.forEach(token => {
          if (token.detectedBreak?.confidence) {
            totalConfidence += token.detectedBreak.confidence;
            tokenCount++;
          }
        });
      });

      return tokenCount > 0 ? totalConfidence / tokenCount : 0.8;
    } catch (error) {
      console.error('Confidence calculation failed:', error);
      return 0.7; // Default confidence
    }
  }

  /**
   * Detect document language
   * @param {string} text - Extracted text
   * @returns {Promise<string>} Detected language code
   */
  async detectLanguage(text) {
    try {
      // Simple language detection based on common words
      // In production, you might want to use Google Cloud Translation API
      const languages = {
        en: ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'],
        es: ['el', 'la', 'los', 'las', 'y', 'o', 'pero', 'en', 'de', 'con', 'por', 'para'],
        fr: ['le', 'la', 'les', 'et', 'ou', 'mais', 'dans', 'de', 'avec', 'par', 'pour'],
        de: ['der', 'die', 'das', 'und', 'oder', 'aber', 'in', 'von', 'mit', 'für'],
      };

      const words = text.toLowerCase().split(/\s+/).slice(0, 100);
      const scores = {};

      Object.keys(languages).forEach(lang => {
        scores[lang] = 0;
        languages[lang].forEach(commonWord => {
          scores[lang] += words.filter(word => word === commonWord).length;
        });
      });

      const detectedLang = Object.keys(scores).reduce((a, b) => 
        scores[a] > scores[b] ? a : b
      );

      return scores[detectedLang] > 0 ? detectedLang : 'en';
    } catch (error) {
      console.error('Language detection failed:', error);
      return 'en';
    }
  }

  /**
   * Split text into clauses/sections
   * @param {string} text - Document text
   * @returns {Array} Array of clause objects
   */
  splitIntoClauses(text) {
    try {
      // Simple clause detection based on patterns
      const clausePatterns = [
        /^\d+\.\s+/gm, // Numbered sections (1. 2. 3.)
        /^[A-Z][^.!?]*[.!?]\s*/gm, // Sentences starting with capital letters
        /\n\s*\n/g, // Paragraph breaks
      ];

      let clauses = [];
      const lines = text.split('\n');
      let currentClause = '';
      let lineNumber = 0;

      lines.forEach((line, index) => {
        lineNumber = index + 1;
        const trimmedLine = line.trim();

        if (trimmedLine.length === 0) {
          if (currentClause.trim().length > 0) {
            clauses.push({
              text: currentClause.trim(),
              startLine: Math.max(1, lineNumber - currentClause.split('\n').length),
              endLine: lineNumber - 1,
            });
            currentClause = '';
          }
        } else {
          currentClause += line + '\n';
        }
      });

      // Add final clause if exists
      if (currentClause.trim().length > 0) {
        clauses.push({
          text: currentClause.trim(),
          startLine: Math.max(1, lineNumber - currentClause.split('\n').length + 1),
          endLine: lineNumber,
        });
      }

      // Filter out very short clauses
      clauses = clauses.filter(clause => 
        clause.text.length > 20 && clause.text.split(' ').length > 3
      );

      return clauses;
    } catch (error) {
      console.error('Clause splitting failed:', error);
      return [{
        text,
        startLine: 1,
        endLine: text.split('\n').length,
      }];
    }
  }

  /**
   * Validate extracted text quality
   * @param {string} text - Extracted text
   * @returns {Object} Quality assessment
   */
  validateTextQuality(text) {
    try {
      const metrics = {
        length: text.length,
        wordCount: text.split(/\s+/).filter(word => word.length > 0).length,
        avgWordLength: 0,
        specialCharRatio: 0,
        digitRatio: 0,
        uppercaseRatio: 0,
        quality: 'good',
      };

      if (metrics.wordCount > 0) {
        const totalCharacters = text.replace(/\s/g, '').length;
        metrics.avgWordLength = totalCharacters / metrics.wordCount;
        
        const specialChars = text.match(/[^a-zA-Z0-9\s]/g) || [];
        metrics.specialCharRatio = specialChars.length / totalCharacters;
        
        const digits = text.match(/\d/g) || [];
        metrics.digitRatio = digits.length / totalCharacters;
        
        const uppercase = text.match(/[A-Z]/g) || [];
        metrics.uppercaseRatio = uppercase.length / totalCharacters;
      }

      // Determine quality
      if (metrics.specialCharRatio > 0.3 || metrics.avgWordLength < 2 || metrics.avgWordLength > 15) {
        metrics.quality = 'poor';
      } else if (metrics.specialCharRatio > 0.1 || metrics.uppercaseRatio > 0.3) {
        metrics.quality = 'fair';
      }

      return metrics;
    } catch (error) {
      console.error('Text quality validation failed:', error);
      return { quality: 'unknown' };
    }
  }
}

module.exports = DocumentProcessingService;