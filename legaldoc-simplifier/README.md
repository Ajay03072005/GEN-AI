# LegalDoc Simplifier

A comprehensive AI-powered legal document analysis platform that simplifies complex legal documents, provides risk assessments, and offers intelligent chat assistance for legal professionals and businesses.

## 🚀 Features

- **📄 Document Upload & Processing**: Support for PDF, DOC, DOCX, and TXT files with drag-and-drop interface
- **🤖 AI-Powered Analysis**: Automatic clause extraction, risk assessment, and document summarization
- **📊 Interactive Risk Radar**: Visual representation of document risks across legal, financial, operational, and compliance categories
- **💬 Intelligent Chat**: Ask questions about your documents using advanced AI with contextual understanding
- **🔐 User Authentication**: Secure login, registration, and comprehensive profile management
- **📁 Document Management**: Organize, search, filter, and track your legal documents with metadata
- **⚡ Real-time Processing**: Live progress tracking for document analysis
- **🔍 Clause Extraction**: Identify and categorize specific clauses with risk ratings
- **📈 Analytics Dashboard**: Track usage, document processing history, and risk trends
- **� Docker Ready**: Full containerization with production-ready deployment configurations
- **☁️ Cloud Native**: Built for Google Cloud Platform with auto-scaling and high availability
- **🔒 Enterprise Security**: End-to-end encryption, secure file storage, and compliance ready

```
legaldoc-simplifier/
├── backend/                    # Node.js/Express API server
│   ├── src/
│   │   ├── controllers/       # Route controllers
│   │   ├── middleware/        # Express middleware
│   │   ├── models/           # MongoDB models
│   │   ├── routes/           # API routes
│   │   ├── services/         # Business logic
│   │   └── utils/            # Utility functions
│   ├── scripts/              # Database and utility scripts
│   ├── Dockerfile            # Backend container configuration
│   └── package.json
├── frontend/                   # React.js client application
│   ├── public/               # Static assets
│   ├── src/
│   │   ├── components/       # Reusable UI components
│   │   ├── pages/            # Page components
│   │   ├── contexts/         # React contexts
│   │   ├── hooks/            # Custom React hooks
│   │   ├── services/         # API service functions
│   │   └── utils/            # Helper utilities
│   ├── docker/               # Frontend Docker configs
│   ├── Dockerfile            # Frontend container configuration
│   └── package.json
├── docs/                      # Documentation
│   ├── API.md                # Comprehensive API documentation
│   ├── DEPLOYMENT.md         # Deployment guide
│   └── DOCKER.md             # Docker setup guide
├── deploy/                    # Deployment configurations
│   ├── backend-cloudrun.yaml # Cloud Run backend config
│   ├── frontend-cloudrun.yaml# Cloud Run frontend config
│   ├── deploy.sh             # Automated deployment script
│   └── deploy.ps1            # Windows deployment script
├── db/                       # Database configurations
│   └── init-mongo.js         # Database initialization
├── docker-compose.yml        # Development orchestration
├── docker-compose.prod.yml   # Production orchestration
└── README.md
```

## 🛠 Tech Stack

### Backend
- **Node.js** with Express.js framework
- **MongoDB** with Mongoose ODM for data persistence
- **JWT** for stateless authentication & authorization
- **bcrypt** for secure password hashing
- **Google Cloud Storage** for secure file storage and management
- **Google Document AI** for intelligent text extraction and OCR
- **Google Vertex AI** for advanced document analysis and NLP
- **Express middleware** for security (helmet, CORS, rate limiting)
- **Multer** for efficient file upload handling

### Frontend
- **React.js** with modern JSX and React Hooks
- **React Router v6** for client-side navigation and routing
- **TailwindCSS** for responsive, utility-first styling
- **Framer Motion** for smooth animations and transitions
- **Recharts** for interactive data visualization and charts
- **React Dropzone** for enhanced drag-and-drop file uploads
- **React Query** for efficient server state management
- **React Hook Form** with Yup validation for form handling
- **Axios** for HTTP client with interceptors

### Infrastructure & DevOps
- **Docker** & Docker Compose for development and production containerization
- **Google Cloud Platform** for comprehensive cloud services
- **Google Cloud Run** for serverless, auto-scaling deployment
- **Google Cloud Build** for CI/CD pipeline automation
- **Google Secret Manager** for secure credential management
- **MongoDB Atlas** for managed database with automatic backups
- **NGINX** for production static file serving and reverse proxy
- **GitHub Actions** for automated testing and deployment

### Development & Quality
- **ESLint** & Prettier for code quality and formatting
- **Jest** & React Testing Library for comprehensive testing
- **Swagger/OpenAPI** for API documentation
- **Helmet.js** for security headers and protection
- **Express Rate Limit** for API rate limiting and abuse prevention

## 📁 Project Structure

## 🚀 Quick Start

### Prerequisites
- Node.js 18.x or higher
- Docker & Docker Compose
- MongoDB (local) or MongoDB Atlas account
- Google Cloud Platform account with billing enabled

### 1. Clone & Setup
```bash
git clone https://github.com/your-org/legaldoc-simplifier.git
cd legaldoc-simplifier

# Copy environment templates
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Configure Environment Variables
Edit the `.env` files with your configuration:

**Backend (`backend/.env`)**:
```env
NODE_ENV=development
PORT=5000
MONGODB_URI=mongodb://localhost:27017/legaldoc
JWT_SECRET=your-super-secret-jwt-key-here
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_STORAGE_BUCKET=your-storage-bucket
GOOGLE_APPLICATION_CREDENTIALS=./google-service-key.json
DOCUMENT_AI_PROCESSOR_ID=your-processor-id
```

**Frontend (`frontend/.env`)**:
```env
REACT_APP_API_URL=http://localhost:5000/api
REACT_APP_MAX_FILE_SIZE=10485760
```

### 3. Choose Your Setup Method

#### Option A: Docker (Recommended)
```bash
# Start all services with Docker Compose
docker-compose up -d

# Initialize database
docker-compose exec backend npm run init-db

# View logs
docker-compose logs -f
```

#### Option B: Local Development
```bash
# Start MongoDB locally
sudo systemctl start mongod  # Linux
brew services start mongodb-community  # macOS

# Backend
cd backend
npm install
npm run dev

# Frontend (in another terminal)
cd frontend
npm install
npm start
```

### 4. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:5000/api
- **API Health Check**: http://localhost:5000/api/health

### 5. Initial Setup
1. Register a new user account
2. Upload a sample legal document (PDF, DOC, DOCX)
3. Wait for AI processing to complete
4. Explore risk analysis and chat with your document!

## Environment Setup

### Backend Environment Variables
```env
NODE_ENV=development
PORT=3001
MONGODB_URI=mongodb://localhost:27017/legaldoc
JWT_SECRET=your-jwt-secret
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_STORAGE_BUCKET=your-storage-bucket
GOOGLE_APPLICATION_CREDENTIALS=path/to/service-account.json
PINECONE_API_KEY=your-pinecone-key
PINECONE_ENVIRONMENT=your-pinecone-env
```

### Frontend Environment Variables
```env
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_GOOGLE_CLOUD_PROJECT_ID=your-project-id
```

## 📚 API Documentation

### Core Endpoints

#### Authentication
```bash
POST /api/auth/register    # Create new user account
POST /api/auth/login       # User authentication
POST /api/auth/refresh     # Refresh access token
```

#### Document Management
```bash
POST /api/documents/upload           # Upload document for processing
GET  /api/documents                  # List user documents with pagination
GET  /api/documents/{id}             # Get document details
DELETE /api/documents/{id}           # Delete document
POST /api/documents/{id}/process     # Initiate AI processing
GET  /api/documents/{id}/status      # Check processing status
```

#### Analysis & Insights
```bash
GET /api/documents/{id}/analysis     # Get comprehensive analysis
GET /api/documents/{id}/clauses      # Get extracted clauses
GET /api/documents/{id}/summary      # Get document summary
```

#### AI Chat
```bash
POST /api/documents/{id}/chat/start           # Start chat session
POST /api/documents/{id}/chat/{session}/message  # Send message
GET  /api/documents/{id}/chat/{session}/history  # Get chat history
```

#### User Management
```bash
GET /api/users/profile      # Get user profile
PUT /api/users/profile      # Update profile
GET /api/users/usage        # Get usage statistics
```

For detailed API documentation with request/response examples, see [docs/API.md](./docs/API.md).

## Security Features

- JWT-based authentication
- Bcrypt password hashing
- Cloud KMS encryption for sensitive documents
- Cloud DLP for PII redaction
- CORS protection
- Rate limiting
- Input validation and sanitization

## 🚀 Deployment

### Production Deployment

#### Google Cloud Run (Recommended)
```bash
# Automated deployment
./deploy/deploy.sh

# Manual deployment
gcloud run deploy legaldoc-backend \
  --image gcr.io/PROJECT_ID/backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated

gcloud run deploy legaldoc-frontend \
  --image gcr.io/PROJECT_ID/frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

#### Docker Production
```bash
# Production build
docker-compose -f docker-compose.prod.yml up -d

# Scale services
docker-compose -f docker-compose.prod.yml up -d --scale backend=3
```

#### Traditional Hosting
```bash
# Build frontend for production
cd frontend
npm run build

# Start backend in production mode
cd backend
NODE_ENV=production npm start
```

For comprehensive deployment instructions, see [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md).

## 🔒 Security Features

- **Authentication**: JWT-based stateless authentication with secure token management
- **Password Security**: bcrypt hashing with configurable salt rounds
- **File Security**: Secure file upload validation and virus scanning
- **API Security**: Rate limiting, CORS protection, and request validation
- **Data Encryption**: End-to-end encryption for sensitive document data
- **Access Control**: Role-based permissions and resource-level authorization
- **Audit Logging**: Comprehensive logging for security monitoring
- **Infrastructure Security**: Google Cloud security best practices

## 🧪 Testing

```bash
# Backend tests
cd backend
npm test
npm run test:coverage

# Frontend tests
cd frontend
npm test
npm run test:coverage

# Integration tests
npm run test:e2e

# Security testing
npm audit
npm run security-scan
```

## 📊 Monitoring & Analytics

- **Health Checks**: Built-in health monitoring endpoints
- **Performance Metrics**: Response time and throughput tracking
- **Error Tracking**: Comprehensive error logging and alerting
- **Usage Analytics**: Document processing and user activity metrics
- **Resource Monitoring**: Server resources and database performance
- **Security Monitoring**: Authentication attempts and security events

## 🤝 Contributing

We welcome contributions! Please see our contributing guidelines:

1. **Fork the repository**
2. **Create a feature branch**: `git checkout -b feature/amazing-feature`
3. **Make your changes**
4. **Add tests** for new functionality
5. **Ensure all tests pass**: `npm test`
6. **Commit your changes**: `git commit -m 'Add amazing feature'`
7. **Push to the branch**: `git push origin feature/amazing-feature`
8. **Submit a pull request**

### Development Guidelines
- Follow ESLint and Prettier configurations
- Write unit tests for new features
- Update documentation for API changes
- Follow semantic versioning for releases

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🆘 Support

- **Documentation**: [docs/](./docs/)
- **API Reference**: [docs/API.md](./docs/API.md)
- **Deployment Guide**: [docs/DEPLOYMENT.md](./docs/DEPLOYMENT.md)
- **Issues**: [GitHub Issues](https://github.com/your-org/legaldoc-simplifier/issues)
- **Discussions**: [GitHub Discussions](https://github.com/your-org/legaldoc-simplifier/discussions)

## ⚠️ Legal Disclaimer

**Important**: This application provides AI-generated analysis of legal documents for informational purposes only. The summaries, risk assessments, and suggestions are not legal advice. Always consult with a qualified attorney for legal matters and before making any decisions based on document analysis.