# LegalDoc Simplifier - Deployment Guide

## 🚀 Quick Deployment

### Local Development
```bash
# Clone and setup
git clone <repository-url>
cd legaldoc-simplifier

# Setup environment
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env

# Start with Docker Compose
docker-compose up -d

# Access the application
# Frontend: http://localhost:3000
# Backend: http://localhost:3001
```

### Google Cloud Run Production
```bash
# Prerequisites
gcloud auth login
docker --version

# Deploy (automated)
chmod +x deploy/deploy.sh
./deploy/deploy.sh

# Or using PowerShell (Windows)
.\deploy\deploy.ps1
```

## 📋 Environment Configuration

### Required Environment Variables

#### Backend (.env)
```bash
# Database
MONGODB_URI=mongodb://your-mongodb-uri

# Security
JWT_SECRET=your-super-secret-key
BCRYPT_ROUNDS=12

# Google Cloud
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_STORAGE_BUCKET=your-bucket-name
GOOGLE_CLOUD_DOCUMENTAI_PROCESSOR_ID=your-processor-id

# AI Services
PINECONE_API_KEY=your-pinecone-key
PINECONE_ENVIRONMENT=your-pinecone-env
```

#### Frontend (.env)
```bash
# API Configuration
REACT_APP_API_URL=https://your-backend-url/api

# Feature Flags
REACT_APP_ENABLE_CHAT=true
REACT_APP_ENABLE_RISK_RADAR=true
```

## 🔧 Manual Deployment Steps

### 1. Build Docker Images
```bash
# Backend
cd backend
docker build -t legaldoc-backend .

# Frontend
cd frontend
docker build -t legaldoc-frontend .
```

### 2. Push to Registry
```bash
# Tag images
docker tag legaldoc-backend gcr.io/PROJECT_ID/legaldoc-backend
docker tag legaldoc-frontend gcr.io/PROJECT_ID/legaldoc-frontend

# Push to Google Container Registry
docker push gcr.io/PROJECT_ID/legaldoc-backend
docker push gcr.io/PROJECT_ID/legaldoc-frontend
```

### 3. Deploy to Cloud Run
```bash
# Deploy backend
gcloud run deploy legaldoc-backend \
  --image gcr.io/PROJECT_ID/legaldoc-backend \
  --region us-central1 \
  --allow-unauthenticated

# Deploy frontend
gcloud run deploy legaldoc-frontend \
  --image gcr.io/PROJECT_ID/legaldoc-frontend \
  --region us-central1 \
  --allow-unauthenticated
```

## 🔍 Verification

### Health Checks
```bash
# Backend health
curl http://localhost:3001/api/health

# Frontend health
curl http://localhost:3000/health
```

### Service Status
```bash
# Docker Compose
docker-compose ps

# Cloud Run
gcloud run services list
```

## 🆘 Troubleshooting

### Common Issues

#### Build Failures
```bash
# Clear Docker cache
docker builder prune -a

# Rebuild without cache
docker-compose build --no-cache
```

#### Environment Issues
```bash
# Check environment variables
docker-compose exec backend env
docker-compose exec frontend env
```

#### Network Issues
```bash
# Check container connectivity
docker-compose exec frontend ping backend
docker-compose exec backend ping mongodb
```

### Logs
```bash
# View all logs
docker-compose logs -f

# Specific service logs
docker-compose logs -f backend
docker-compose logs -f frontend
docker-compose logs -f mongodb
```

## 📊 Monitoring

### Production Monitoring
- **Health Endpoints**: `/api/health`, `/health`
- **Metrics**: CPU, Memory, Response time
- **Alerts**: Service down, High error rate
- **Logging**: Centralized logging with Cloud Logging

### Performance Metrics
- **Backend**: Request rate, Error rate, Response time
- **Frontend**: Page load time, Bundle size, Core Web Vitals
- **Database**: Query performance, Connection pool

For detailed documentation, see [DOCKER.md](../docs/DOCKER.md)