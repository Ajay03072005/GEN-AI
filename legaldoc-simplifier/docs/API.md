# LegalDoc Simplifier - API Documentation

## Overview

LegalDoc Simplifier provides a comprehensive REST API for AI-powered legal document analysis. This API enables developers to integrate document processing, risk assessment, clause extraction, and intelligent chat capabilities into their applications.

**Base URL**: `https://your-backend-url/api`  
**Version**: v1  
**Authentication**: JWT Bearer Token  

## Table of Contents

1. [Authentication](#authentication)
2. [Users & Profiles](#users--profiles)
3. [Document Management](#document-management)
4. [Document Processing](#document-processing)
5. [Analysis & Risk Assessment](#analysis--risk-assessment)
6. [Chat & AI Interaction](#chat--ai-interaction)
7. [Error Handling](#error-handling)
8. [Rate Limiting](#rate-limiting)
9. [SDKs & Examples](#sdks--examples)

---

## Authentication

### Register User

Create a new user account.

**Endpoint**: `POST /auth/register`

**Request Body**:
```json
{
  "firstName": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "password": "SecurePass123!"
}
```

**Response**: `201 Created`
```json
{
  "success": true,
  "message": "User registered successfully",
  "data": {
    "user": {
      "id": "64f5e2b8c9a1b2c3d4e5f6g7",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "role": "user",
      "isVerified": false,
      "createdAt": "2025-09-19T10:30:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid input data
- `409 Conflict`: Email already exists

---

### Login User

Authenticate and receive access token.

**Endpoint**: `POST /auth/login`

**Request Body**:
```json
{
  "email": "john.doe@example.com",
  "password": "SecurePass123!"
}
```

**Response**: `200 OK`
```json
{
  "success": true,
  "message": "Login successful",
  "data": {
    "user": {
      "id": "64f5e2b8c9a1b2c3d4e5f6g7",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "role": "user",
      "lastLogin": "2025-09-19T10:45:00.000Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

**Error Responses**:
- `401 Unauthorized`: Invalid credentials
- `404 Not Found`: User not found

---

### Refresh Token

Refresh expired access token.

**Endpoint**: `POST /auth/refresh`

**Headers**:
```
Authorization: Bearer <expired_token>
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "expiresAt": "2025-09-20T10:45:00.000Z"
  }
}
```

---

## Users & Profiles

### Get Current User Profile

Retrieve authenticated user's profile information.

**Endpoint**: `GET /users/profile`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "64f5e2b8c9a1b2c3d4e5f6g7",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "role": "user",
    "preferences": {
      "theme": "light",
      "notifications": true,
      "language": "en"
    },
    "usage": {
      "documentsProcessed": 45,
      "monthlyLimit": 100,
      "planType": "pro"
    },
    "createdAt": "2025-09-19T10:30:00.000Z",
    "lastLogin": "2025-09-19T10:45:00.000Z"
  }
}
```

---

### Update User Profile

Update user profile information.

**Endpoint**: `PUT /users/profile`

**Headers**:
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body**:
```json
{
  "firstName": "John",
  "lastName": "Smith",
  "preferences": {
    "theme": "dark",
    "notifications": false,
    "language": "en"
  }
}
```

**Response**: `200 OK`
```json
{
  "success": true,
  "message": "Profile updated successfully",
  "data": {
    "id": "64f5e2b8c9a1b2c3d4e5f6g7",
    "firstName": "John",
    "lastName": "Smith",
    "email": "john.doe@example.com",
    "preferences": {
      "theme": "dark",
      "notifications": false,
      "language": "en"
    },
    "updatedAt": "2025-09-19T11:00:00.000Z"
  }
}
```

---

## Document Management

### Upload Document

Upload a legal document for processing.

**Endpoint**: `POST /documents/upload`

**Headers**:
```
Authorization: Bearer <access_token>
Content-Type: multipart/form-data
```

**Request Body** (multipart/form-data):
```
file: [Document file - PDF, DOCX, DOC, TXT]
metadata: {
  "title": "Contract Agreement",
  "description": "Service agreement for Q4 2025",
  "tags": ["contract", "service", "q4"],
  "category": "contract"
}
```

**Response**: `201 Created`
```json
{
  "success": true,
  "message": "Document uploaded successfully",
  "data": {
    "id": "64f5e2b8c9a1b2c3d4e5f6g8",
    "fileName": "contract_agreement.pdf",
    "originalName": "Service Contract Q4 2025.pdf",
    "fileSize": 2048576,
    "mimeType": "application/pdf",
    "title": "Contract Agreement",
    "description": "Service agreement for Q4 2025",
    "tags": ["contract", "service", "q4"],
    "category": "contract",
    "status": "uploaded",
    "uploadDate": "2025-09-19T11:15:00.000Z",
    "userId": "64f5e2b8c9a1b2c3d4e5f6g7"
  }
}
```

**Error Responses**:
- `400 Bad Request`: Invalid file format or size
- `413 Payload Too Large`: File exceeds size limit
- `429 Too Many Requests`: Upload rate limit exceeded

---

### Get User Documents

Retrieve list of user's documents with pagination and filtering.

**Endpoint**: `GET /documents`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Query Parameters**:
- `page` (integer, default: 1): Page number
- `limit` (integer, default: 10, max: 50): Items per page
- `status` (string): Filter by status (uploaded, processing, completed, failed)
- `category` (string): Filter by category
- `search` (string): Search in title and description
- `sortBy` (string): Sort field (uploadDate, title, status)
- `sortOrder` (string): Sort order (asc, desc)

**Example Request**:
```
GET /documents?page=1&limit=10&status=completed&sortBy=uploadDate&sortOrder=desc
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "documents": [
      {
        "id": "64f5e2b8c9a1b2c3d4e5f6g8",
        "fileName": "contract_agreement.pdf",
        "title": "Contract Agreement",
        "description": "Service agreement for Q4 2025",
        "category": "contract",
        "status": "completed",
        "uploadDate": "2025-09-19T11:15:00.000Z",
        "processedDate": "2025-09-19T11:18:00.000Z",
        "fileSize": 2048576,
        "analysis": {
          "riskScore": 65,
          "clauseCount": 24,
          "pageCount": 8
        }
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 45,
      "pages": 5,
      "hasNext": true,
      "hasPrev": false
    }
  }
}
```

---

### Get Document Details

Retrieve detailed information about a specific document.

**Endpoint**: `GET /documents/{documentId}`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "64f5e2b8c9a1b2c3d4e5f6g8",
    "fileName": "contract_agreement.pdf",
    "originalName": "Service Contract Q4 2025.pdf",
    "title": "Contract Agreement",
    "description": "Service agreement for Q4 2025",
    "tags": ["contract", "service", "q4"],
    "category": "contract",
    "status": "completed",
    "uploadDate": "2025-09-19T11:15:00.000Z",
    "processedDate": "2025-09-19T11:18:00.000Z",
    "fileSize": 2048576,
    "mimeType": "application/pdf",
    "downloadUrl": "https://storage.googleapis.com/bucket/documents/...",
    "metadata": {
      "pageCount": 8,
      "wordCount": 3245,
      "language": "en"
    },
    "analysis": {
      "id": "64f5e2b8c9a1b2c3d4e5f6g9",
      "riskScore": 65,
      "riskLevel": "medium",
      "clauseCount": 24,
      "summary": "Standard service agreement with moderate risk factors...",
      "completedAt": "2025-09-19T11:18:00.000Z"
    }
  }
}
```

**Error Responses**:
- `404 Not Found`: Document not found
- `403 Forbidden`: No access to document

---

### Delete Document

Delete a document and all associated data.

**Endpoint**: `DELETE /documents/{documentId}`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Response**: `200 OK`
```json
{
  "success": true,
  "message": "Document deleted successfully"
}
```

---

## Document Processing

### Process Document

Initiate AI processing for an uploaded document.

**Endpoint**: `POST /documents/{documentId}/process`

**Headers**:
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body**:
```json
{
  "options": {
    "extractClauses": true,
    "riskAssessment": true,
    "generateSummary": true,
    "enableChat": true,
    "language": "en"
  }
}
```

**Response**: `202 Accepted`
```json
{
  "success": true,
  "message": "Document processing initiated",
  "data": {
    "processingId": "64f5e2b8c9a1b2c3d4e5f6h0",
    "estimatedDuration": 180,
    "status": "processing",
    "startedAt": "2025-09-19T11:20:00.000Z"
  }
}
```

---

### Get Processing Status

Check the status of document processing.

**Endpoint**: `GET /documents/{documentId}/processing-status`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "processingId": "64f5e2b8c9a1b2c3d4e5f6h0",
    "status": "processing",
    "progress": 75,
    "currentStep": "Extracting clauses",
    "steps": [
      {
        "name": "Text extraction",
        "status": "completed",
        "duration": 30
      },
      {
        "name": "Clause identification",
        "status": "completed",
        "duration": 45
      },
      {
        "name": "Risk assessment",
        "status": "in_progress",
        "progress": 60
      },
      {
        "name": "Summary generation",
        "status": "pending"
      }
    ],
    "startedAt": "2025-09-19T11:20:00.000Z",
    "estimatedCompletion": "2025-09-19T11:23:00.000Z"
  }
}
```

---

## Analysis & Risk Assessment

### Get Document Analysis

Retrieve comprehensive analysis results for a processed document.

**Endpoint**: `GET /documents/{documentId}/analysis`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "id": "64f5e2b8c9a1b2c3d4e5f6g9",
    "documentId": "64f5e2b8c9a1b2c3d4e5f6g8",
    "riskAssessment": {
      "overallScore": 65,
      "riskLevel": "medium",
      "categories": {
        "legal": {
          "score": 70,
          "issues": [
            "Broad indemnification clause",
            "Limited liability cap below industry standard"
          ]
        },
        "financial": {
          "score": 55,
          "issues": [
            "Payment terms favor counterparty",
            "No late payment penalties"
          ]
        },
        "operational": {
          "score": 60,
          "issues": [
            "Vague service level agreements",
            "Insufficient termination notice"
          ]
        },
        "compliance": {
          "score": 80,
          "issues": [
            "GDPR compliance clauses present"
          ]
        }
      },
      "recommendations": [
        "Negotiate more balanced indemnification terms",
        "Include late payment penalty clauses",
        "Clarify service level requirements"
      ]
    },
    "summary": {
      "overview": "This is a standard service agreement between...",
      "keyTerms": [
        "Service period: 12 months",
        "Payment: Monthly in arrears",
        "Termination: 30 days notice"
      ],
      "criticalClauses": [
        "Indemnification (Section 8.2)",
        "Limitation of liability (Section 9.1)",
        "Confidentiality (Section 6.3)"
      ]
    },
    "metrics": {
      "readabilityScore": 75,
      "complexityLevel": "medium",
      "pageCount": 8,
      "wordCount": 3245,
      "clauseCount": 24
    },
    "completedAt": "2025-09-19T11:18:00.000Z"
  }
}
```

---

### Get Document Clauses

Retrieve extracted and categorized clauses from a document.

**Endpoint**: `GET /documents/{documentId}/clauses`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Query Parameters**:
- `type` (string): Filter by clause type
- `riskLevel` (string): Filter by risk level (low, medium, high)
- `page` (integer): Page number
- `limit` (integer): Items per page

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "clauses": [
      {
        "id": "64f5e2b8c9a1b2c3d4e5f6h1",
        "type": "indemnification",
        "title": "Indemnification Clause",
        "content": "The Service Provider agrees to indemnify and hold harmless...",
        "position": {
          "page": 6,
          "section": "8.2",
          "startChar": 2450,
          "endChar": 2890
        },
        "riskLevel": "high",
        "riskScore": 85,
        "analysis": {
          "summary": "Broad indemnification clause favoring the client",
          "concerns": [
            "No mutual indemnification",
            "Unlimited liability exposure",
            "Broad scope of covered damages"
          ],
          "recommendations": [
            "Negotiate mutual indemnification",
            "Add liability caps",
            "Narrow scope to material breaches"
          ]
        },
        "relatedClauses": [
          "64f5e2b8c9a1b2c3d4e5f6h2"
        ]
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 10,
      "total": 24,
      "pages": 3
    },
    "summary": {
      "byType": {
        "indemnification": 2,
        "liability": 3,
        "termination": 4,
        "payment": 5,
        "confidentiality": 2,
        "other": 8
      },
      "byRiskLevel": {
        "high": 6,
        "medium": 12,
        "low": 6
      }
    }
  }
}
```

---

## Chat & AI Interaction

### Start Chat Session

Initiate a chat session with the AI assistant for a specific document.

**Endpoint**: `POST /documents/{documentId}/chat/start`

**Headers**:
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body**:
```json
{
  "context": {
    "focusAreas": ["risk_assessment", "clause_review"],
    "language": "en"
  }
}
```

**Response**: `201 Created`
```json
{
  "success": true,
  "message": "Chat session started",
  "data": {
    "sessionId": "64f5e2b8c9a1b2c3d4e5f6h3",
    "documentId": "64f5e2b8c9a1b2c3d4e5f6g8",
    "startedAt": "2025-09-19T11:30:00.000Z",
    "context": {
      "documentTitle": "Contract Agreement",
      "analysisAvailable": true,
      "clausesExtracted": true
    }
  }
}
```

---

### Send Chat Message

Send a message to the AI assistant and receive a response.

**Endpoint**: `POST /documents/{documentId}/chat/{sessionId}/message`

**Headers**:
```
Authorization: Bearer <access_token>
Content-Type: application/json
```

**Request Body**:
```json
{
  "message": "What are the main risks in this contract?",
  "options": {
    "includeReferences": true,
    "responseStyle": "detailed"
  }
}
```

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "messageId": "64f5e2b8c9a1b2c3d4e5f6h4",
    "response": {
      "text": "Based on my analysis of this contract, I've identified several key risks:\n\n1. **High Indemnification Risk (Score: 85/100)**\n   - The indemnification clause in Section 8.2 is heavily skewed in favor of the client\n   - No mutual indemnification protection\n   - Unlimited liability exposure\n\n2. **Financial Risk (Score: 55/100)**\n   - Payment terms favor the counterparty with monthly arrears\n   - No late payment penalties specified\n   - Limited recourse for payment delays\n\n3. **Operational Risk (Score: 60/100)**\n   - Service level agreements are vaguely defined\n   - Insufficient termination notice period\n   - Unclear performance metrics\n\nWould you like me to elaborate on any of these areas or discuss potential mitigation strategies?",
      "references": [
        {
          "type": "clause",
          "id": "64f5e2b8c9a1b2c3d4e5f6h1",
          "title": "Indemnification Clause",
          "section": "8.2"
        },
        {
          "type": "analysis",
          "category": "financial",
          "score": 55
        }
      ],
      "suggestedQuestions": [
        "How can we mitigate the indemnification risks?",
        "What are industry-standard payment terms?",
        "Can you review the termination clauses?"
      ]
    },
    "timestamp": "2025-09-19T11:32:00.000Z"
  }
}
```

---

### Get Chat History

Retrieve the conversation history for a chat session.

**Endpoint**: `GET /documents/{documentId}/chat/{sessionId}/history`

**Headers**:
```
Authorization: Bearer <access_token>
```

**Query Parameters**:
- `page` (integer): Page number
- `limit` (integer): Messages per page

**Response**: `200 OK`
```json
{
  "success": true,
  "data": {
    "sessionId": "64f5e2b8c9a1b2c3d4e5f6h3",
    "messages": [
      {
        "id": "64f5e2b8c9a1b2c3d4e5f6h4",
        "type": "user",
        "content": "What are the main risks in this contract?",
        "timestamp": "2025-09-19T11:31:00.000Z"
      },
      {
        "id": "64f5e2b8c9a1b2c3d4e5f6h5",
        "type": "assistant",
        "content": "Based on my analysis of this contract...",
        "references": [...],
        "timestamp": "2025-09-19T11:32:00.000Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 50,
      "total": 2
    },
    "sessionInfo": {
      "startedAt": "2025-09-19T11:30:00.000Z",
      "messageCount": 2,
      "lastActivity": "2025-09-19T11:32:00.000Z"
    }
  }
}
```

---

## Error Handling

### Error Response Format

All API errors follow a consistent format:

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Request validation failed",
    "details": [
      {
        "field": "email",
        "message": "Valid email address is required"
      }
    ],
    "timestamp": "2025-09-19T11:35:00.000Z",
    "requestId": "req_64f5e2b8c9a1b2c3d4e5f6h6"
  }
}
```

### Common Error Codes

| Code | Status | Description |
|------|--------|-------------|
| `VALIDATION_ERROR` | 400 | Request validation failed |
| `UNAUTHORIZED` | 401 | Authentication required |
| `FORBIDDEN` | 403 | Insufficient permissions |
| `NOT_FOUND` | 404 | Resource not found |
| `CONFLICT` | 409 | Resource already exists |
| `PAYLOAD_TOO_LARGE` | 413 | File size exceeds limit |
| `RATE_LIMIT_EXCEEDED` | 429 | Too many requests |
| `INTERNAL_ERROR` | 500 | Server error |
| `SERVICE_UNAVAILABLE` | 503 | Service temporarily unavailable |

---

## Rate Limiting

### Limits by Endpoint Category

| Category | Limit | Window |
|----------|-------|--------|
| Authentication | 10 requests | 15 minutes |
| File Upload | 5 uploads | 1 hour |
| Document Processing | 20 requests | 1 hour |
| Chat Messages | 100 messages | 1 hour |
| General API | 1000 requests | 1 hour |

### Rate Limit Headers

```
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1694847600
X-RateLimit-Window: 3600
```

### Rate Limit Exceeded Response

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Try again in 45 minutes.",
    "details": {
      "limit": 5,
      "window": 3600,
      "resetAt": "2025-09-19T12:30:00.000Z"
    }
  }
}
```

---

## SDKs & Examples

### JavaScript/Node.js Example

```javascript
const LegalDocClient = require('@legaldoc/client');

const client = new LegalDocClient({
  apiKey: 'your-api-key',
  baseURL: 'https://api.legaldoc-simplifier.com'
});

// Upload and process document
async function processDocument() {
  try {
    // Upload document
    const upload = await client.documents.upload({
      file: fs.createReadStream('./contract.pdf'),
      metadata: {
        title: 'Service Contract',
        category: 'contract'
      }
    });

    console.log('Document uploaded:', upload.data.id);

    // Start processing
    const processing = await client.documents.process(upload.data.id, {
      extractClauses: true,
      riskAssessment: true,
      generateSummary: true
    });

    // Wait for completion
    const result = await client.documents.waitForProcessing(upload.data.id);
    
    // Get analysis
    const analysis = await client.documents.getAnalysis(upload.data.id);
    console.log('Risk Score:', analysis.data.riskAssessment.overallScore);

    // Start chat
    const chat = await client.chat.start(upload.data.id);
    const response = await client.chat.sendMessage(
      upload.data.id,
      chat.data.sessionId,
      'What are the main risks?'
    );
    
    console.log('AI Response:', response.data.response.text);
    
  } catch (error) {
    console.error('Error:', error.message);
  }
}
```

### Python Example

```python
import legaldoc_client

client = legaldoc_client.Client(
    api_key='your-api-key',
    base_url='https://api.legaldoc-simplifier.com'
)

# Upload and process document
def process_document():
    try:
        # Upload document
        with open('./contract.pdf', 'rb') as file:
            upload = client.documents.upload(
                file=file,
                metadata={
                    'title': 'Service Contract',
                    'category': 'contract'
                }
            )
        
        print(f"Document uploaded: {upload['data']['id']}")
        
        # Start processing
        processing = client.documents.process(
            upload['data']['id'],
            options={
                'extract_clauses': True,
                'risk_assessment': True,
                'generate_summary': True
            }
        )
        
        # Wait for completion
        result = client.documents.wait_for_processing(upload['data']['id'])
        
        # Get analysis
        analysis = client.documents.get_analysis(upload['data']['id'])
        print(f"Risk Score: {analysis['data']['risk_assessment']['overall_score']}")
        
        # Start chat
        chat = client.chat.start(upload['data']['id'])
        response = client.chat.send_message(
            upload['data']['id'],
            chat['data']['session_id'],
            'What are the main risks?'
        )
        
        print(f"AI Response: {response['data']['response']['text']}")
        
    except legaldoc_client.exceptions.LegalDocError as e:
        print(f"Error: {e.message}")
```

### cURL Examples

#### Upload Document
```bash
curl -X POST "https://api.legaldoc-simplifier.com/api/documents/upload" \
  -H "Authorization: Bearer your-access-token" \
  -F "file=@contract.pdf" \
  -F 'metadata={"title":"Service Contract","category":"contract"}'
```

#### Get Analysis
```bash
curl -X GET "https://api.legaldoc-simplifier.com/api/documents/{documentId}/analysis" \
  -H "Authorization: Bearer your-access-token" \
  -H "Accept: application/json"
```

#### Send Chat Message
```bash
curl -X POST "https://api.legaldoc-simplifier.com/api/documents/{documentId}/chat/{sessionId}/message" \
  -H "Authorization: Bearer your-access-token" \
  -H "Content-Type: application/json" \
  -d '{
    "message": "What are the main risks in this contract?",
    "options": {
      "includeReferences": true,
      "responseStyle": "detailed"
    }
  }'
```

---

## Webhooks (Optional)

### Processing Completion Webhook

Receive notifications when document processing is complete.

**Endpoint Configuration**: Configure in your dashboard  
**Method**: `POST`  
**Headers**: 
```
X-LegalDoc-Signature: sha256=<signature>
X-LegalDoc-Event: document.processing.completed
```

**Payload**:
```json
{
  "event": "document.processing.completed",
  "timestamp": "2025-09-19T11:18:00.000Z",
  "data": {
    "documentId": "64f5e2b8c9a1b2c3d4e5f6g8",
    "userId": "64f5e2b8c9a1b2c3d4e5f6g7",
    "processingId": "64f5e2b8c9a1b2c3d4e5f6h0",
    "status": "completed",
    "duration": 180,
    "analysis": {
      "riskScore": 65,
      "clauseCount": 24
    }
  }
}
```

---

## Support & Resources

- **API Status**: https://status.legaldoc-simplifier.com
- **Documentation**: https://docs.legaldoc-simplifier.com
- **Support**: support@legaldoc-simplifier.com
- **GitHub**: https://github.com/legaldoc-simplifier
- **Community**: https://community.legaldoc-simplifier.com

---

**Last Updated**: September 19, 2025  
**API Version**: v1.0.0