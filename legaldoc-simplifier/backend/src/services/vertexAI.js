const { VertexAI } = require('@google-cloud/vertexai');

class VertexAIService {
  constructor() {
    this.vertex_ai = new VertexAI({
      project: process.env.GOOGLE_CLOUD_PROJECT_ID,
      location: process.env.VERTEX_AI_LOCATION || 'us-central1',
    });
    
    this.model = process.env.VERTEX_AI_MODEL || 'text-bison@001';
    this.generativeModel = this.vertex_ai.preview.getGenerativeModel({
      model: this.model,
    });
  }

  /**
   * Generate document summary using Vertex AI
   * @param {string} documentText - Full document text
   * @param {string} documentType - Type of document
   * @returns {Promise<Object>} Generated summary
   */
  async generateSummary(documentText, documentType = 'contract') {
    try {
      const prompt = this.buildSummaryPrompt(documentText, documentType);
      
      const request = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 1024,
          temperature: 0.3,
          topP: 0.8,
          topK: 40,
        },
      };

      const response = await this.generativeModel.generateContent(request);
      const responseText = response.response.candidates[0].content.parts[0].text;
      
      return this.parseSummaryResponse(responseText);
    } catch (error) {
      console.error('Summary generation failed:', error);
      throw new Error(`Failed to generate summary: ${error.message}`);
    }
  }

  /**
   * Analyze document clauses using Vertex AI
   * @param {Array} clauses - Array of clause objects
   * @param {string} documentType - Type of document
   * @returns {Promise<Array>} Analyzed clauses with risk scores
   */
  async analyzeClauses(clauses, documentType = 'contract') {
    try {
      const analyzedClauses = [];
      
      for (const clause of clauses) {
        const analysis = await this.analyzeClause(clause.text, documentType);
        analyzedClauses.push({
          ...clause,
          ...analysis,
        });
      }
      
      return analyzedClauses;
    } catch (error) {
      console.error('Clause analysis failed:', error);
      throw new Error(`Failed to analyze clauses: ${error.message}`);
    }
  }

  /**
   * Analyze a single clause
   * @param {string} clauseText - Clause text
   * @param {string} documentType - Type of document
   * @returns {Promise<Object>} Clause analysis
   */
  async analyzeClause(clauseText, documentType) {
    try {
      const prompt = this.buildClauseAnalysisPrompt(clauseText, documentType);
      
      const request = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 512,
          temperature: 0.2,
          topP: 0.8,
          topK: 40,
        },
      };

      const response = await this.generativeModel.generateContent(request);
      const responseText = response.response.candidates[0].content.parts[0].text;
      
      return this.parseClauseAnalysisResponse(responseText);
    } catch (error) {
      console.error('Single clause analysis failed:', error);
      return this.getDefaultClauseAnalysis();
    }
  }

  /**
   * Generate chat response for document Q&A
   * @param {string} question - User question
   * @param {string} documentText - Document context
   * @param {Array} conversationHistory - Previous conversation
   * @returns {Promise<Object>} Chat response
   */
  async generateChatResponse(question, documentText, conversationHistory = []) {
    try {
      const prompt = this.buildChatPrompt(question, documentText, conversationHistory);
      
      const request = {
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: {
          maxOutputTokens: 512,
          temperature: 0.4,
          topP: 0.9,
          topK: 40,
        },
      };

      const response = await this.generativeModel.generateContent(request);
      const responseText = response.response.candidates[0].content.parts[0].text;
      
      return {
        response: responseText,
        confidence: 0.85, // Placeholder confidence score
        sources: this.extractSourceReferences(responseText, documentText),
      };
    } catch (error) {
      console.error('Chat response generation failed:', error);
      throw new Error(`Failed to generate chat response: ${error.message}`);
    }
  }

  /**
   * Build prompt for document summary
   * @param {string} documentText - Document text
   * @param {string} documentType - Document type
   * @returns {string} Formatted prompt
   */
  buildSummaryPrompt(documentText, documentType) {
    return `You are a legal document analysis expert. Please analyze the following ${documentType} and provide a comprehensive summary.

Document:
"""
${documentText.substring(0, 4000)} ${documentText.length > 4000 ? '...' : ''}
"""

Please provide your analysis in the following JSON format:
{
  "tldr": "Brief 2-3 sentence summary",
  "keyPoints": ["Key point 1", "Key point 2", "Key point 3"],
  "mainTerms": ["Important term 1", "Important term 2"],
  "partiesInvolved": ["Party 1", "Party 2"],
  "overallRiskScore": 0-100,
  "riskBreakdown": {
    "financial": 0-100,
    "privacy": 0-100,
    "commitment": 0-100,
    "hiddenFees": 0-100,
    "rightsLost": 0-100
  },
  "keyFindings": [
    {
      "type": "warning|info|positive|critical",
      "title": "Finding title",
      "description": "Finding description",
      "riskLevel": "low|medium|high|critical"
    }
  ],
  "negotiationSuggestions": [
    {
      "clause": "Clause description",
      "suggestion": "Negotiation suggestion",
      "impact": "low|medium|high",
      "priority": 1-10
    }
  ]
}

Important: Respond ONLY with valid JSON. No additional text or explanations.`;
  }

  /**
   * Build prompt for clause analysis
   * @param {string} clauseText - Clause text
   * @param {string} documentType - Document type
   * @returns {string} Formatted prompt
   */
  buildClauseAnalysisPrompt(clauseText, documentType) {
    return `Analyze this specific clause from a ${documentType}:

Clause:
"""
${clauseText}
"""

Provide analysis in JSON format:
{
  "plainSummary": "Plain language explanation",
  "clauseType": "payment|termination|liability|privacy|intellectual_property|warranty|indemnification|force_majeure|dispute_resolution|governing_law|modification|confidentiality|non_compete|assignment|severability|entire_agreement|other",
  "riskScores": {
    "financial": 0-100,
    "privacy": 0-100,
    "commitment": 0-100,
    "hiddenFees": 0-100,
    "rightsLost": 0-100
  },
  "whatIfScenarios": [
    {
      "scenario": "What if scenario",
      "impact": "Impact description",
      "likelihood": "low|medium|high",
      "severity": "low|medium|high|critical"
    }
  ],
  "negotiationSuggestion": "Specific negotiation advice",
  "alternativeLanguage": "Suggested alternative wording",
  "keyTerms": [
    {
      "term": "Important term",
      "definition": "Definition",
      "importance": "low|medium|high"
    }
  ],
  "flags": [
    {
      "type": "ambiguous|unfavorable|unusual|standard|favorable",
      "description": "Flag description",
      "severity": "low|medium|high|critical"
    }
  ],
  "confidence": 0.0-1.0
}

Respond ONLY with valid JSON.`;
  }

  /**
   * Build prompt for chat response
   * @param {string} question - User question
   * @param {string} documentText - Document context
   * @param {Array} conversationHistory - Previous conversation
   * @returns {string} Formatted prompt
   */
  buildChatPrompt(question, documentText, conversationHistory) {
    let prompt = `You are a helpful legal document assistant. Answer questions about the document clearly and cite specific sections when possible.

Document Context:
"""
${documentText.substring(0, 3000)}${documentText.length > 3000 ? '...' : ''}
"""

`;

    if (conversationHistory.length > 0) {
      prompt += `Previous Conversation:\n`;
      conversationHistory.slice(-3).forEach(entry => {
        prompt += `Human: ${entry.query}\nAssistant: ${entry.response}\n\n`;
      });
    }

    prompt += `Current Question: ${question}

Instructions:
- Provide a clear, helpful answer based on the document
- Reference specific sections or clauses when relevant
- If the answer isn't in the document, say so clearly
- Keep responses concise but informative
- Always end with the disclaimer about legal advice

Response:`;

    return prompt;
  }

  /**
   * Parse summary response from AI
   * @param {string} responseText - AI response
   * @returns {Object} Parsed summary
   */
  parseSummaryResponse(responseText) {
    try {
      // Clean response text and parse JSON
      const cleanedResponse = responseText.trim().replace(/```json\n?|\n?```/g, '');
      const parsed = JSON.parse(cleanedResponse);
      
      return {
        ...parsed,
        disclaimer: "This analysis is generated by AI and is for informational purposes only. It does not constitute legal advice. Always consult with a qualified attorney for legal matters.",
      };
    } catch (error) {
      console.error('Failed to parse summary response:', error);
      return this.getDefaultSummary();
    }
  }

  /**
   * Parse clause analysis response from AI
   * @param {string} responseText - AI response
   * @returns {Object} Parsed clause analysis
   */
  parseClauseAnalysisResponse(responseText) {
    try {
      const cleanedResponse = responseText.trim().replace(/```json\n?|\n?```/g, '');
      const parsed = JSON.parse(cleanedResponse);
      
      return parsed;
    } catch (error) {
      console.error('Failed to parse clause analysis response:', error);
      return this.getDefaultClauseAnalysis();
    }
  }

  /**
   * Extract source references from chat response
   * @param {string} responseText - AI response
   * @param {string} documentText - Original document
   * @returns {Array} Source references
   */
  extractSourceReferences(responseText, documentText) {
    try {
      // Simple pattern matching for line references
      const lineMatches = responseText.match(/line\s+(\d+)(?:-(\d+))?/gi) || [];
      const sectionMatches = responseText.match(/section\s+(\d+(?:\.\d+)?)/gi) || [];
      
      const sources = [];
      
      lineMatches.forEach(match => {
        const numbers = match.match(/\d+/g);
        if (numbers) {
          sources.push({
            type: 'line',
            start: parseInt(numbers[0]),
            end: numbers[1] ? parseInt(numbers[1]) : parseInt(numbers[0]),
          });
        }
      });
      
      sectionMatches.forEach(match => {
        const number = match.match(/\d+(?:\.\d+)?/)[0];
        sources.push({
          type: 'section',
          reference: number,
        });
      });
      
      return sources;
    } catch (error) {
      console.error('Failed to extract source references:', error);
      return [];
    }
  }

  /**
   * Get default summary when AI fails
   * @returns {Object} Default summary
   */
  getDefaultSummary() {
    return {
      tldr: "Document analysis is currently unavailable. Please try again later.",
      keyPoints: ["Analysis pending"],
      mainTerms: [],
      partiesInvolved: [],
      overallRiskScore: 50,
      riskBreakdown: {
        financial: 50,
        privacy: 50,
        commitment: 50,
        hiddenFees: 50,
        rightsLost: 50,
      },
      keyFindings: [],
      negotiationSuggestions: [],
      disclaimer: "This analysis is generated by AI and is for informational purposes only. It does not constitute legal advice. Always consult with a qualified attorney for legal matters.",
    };
  }

  /**
   * Get default clause analysis when AI fails
   * @returns {Object} Default clause analysis
   */
  getDefaultClauseAnalysis() {
    return {
      plainSummary: "Clause analysis is currently unavailable.",
      clauseType: "other",
      riskScores: {
        financial: 50,
        privacy: 50,
        commitment: 50,
        hiddenFees: 50,
        rightsLost: 50,
      },
      whatIfScenarios: [],
      negotiationSuggestion: "Please consult with a legal professional for advice.",
      alternativeLanguage: "",
      keyTerms: [],
      flags: [],
      confidence: 0.5,
    };
  }

  /**
   * Calculate token usage for cost tracking
   * @param {string} input - Input text
   * @param {string} output - Output text
   * @returns {Object} Token usage estimate
   */
  estimateTokenUsage(input, output) {
    // Rough estimation: 1 token ≈ 4 characters for English text
    const inputTokens = Math.ceil(input.length / 4);
    const outputTokens = Math.ceil(output.length / 4);
    
    return {
      input: inputTokens,
      output: outputTokens,
      total: inputTokens + outputTokens,
    };
  }

  /**
   * Estimate cost based on token usage
   * @param {Object} tokenUsage - Token usage object
   * @returns {number} Estimated cost in USD
   */
  estimateCost(tokenUsage) {
    // Vertex AI pricing (approximate)
    const inputCostPer1K = 0.00025; // $0.00025 per 1K input tokens
    const outputCostPer1K = 0.0005; // $0.0005 per 1K output tokens
    
    const inputCost = (tokenUsage.input / 1000) * inputCostPer1K;
    const outputCost = (tokenUsage.output / 1000) * outputCostPer1K;
    
    return inputCost + outputCost;
  }
}

module.exports = VertexAIService;