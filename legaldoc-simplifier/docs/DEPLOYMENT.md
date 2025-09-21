# LegalDoc Simplifier - Deployment Guide

## Overview

This guide provides step-by-step instructions for deploying LegalDoc Simplifier to production environments, including Google Cloud Platform, Docker containers, and local development setup.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Database Configuration](#database-configuration)
4. [Google Cloud Services Setup](#google-cloud-services-setup)
5. [Docker Deployment](#docker-deployment)
6. [Google Cloud Run Deployment](#google-cloud-run-deployment)
7. [Local Development Setup](#local-development-setup)
8. [Environment Variables](#environment-variables)
9. [Health Checks & Monitoring](#health-checks--monitoring)
10. [Troubleshooting](#troubleshooting)

---

## Prerequisites

### Required Tools
- Node.js 18.x or higher
- Docker & Docker Compose
- Google Cloud CLI (`gcloud`)
- MongoDB (local) or MongoDB Atlas (cloud)
- Git

### Accounts & Services
- Google Cloud Platform account with billing enabled
- MongoDB Atlas account (for cloud database)
- GitHub account (for CI/CD)

---

## Environment Setup

### 1. Clone the Repository

```bash
git clone https://github.com/your-org/legaldoc-simplifier.git
cd legaldoc-simplifier
```

### 2. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd ../frontend
npm install
```

### 3. Environment Configuration

Copy environment templates and configure:

**Backend (.env):**
```bash
cd backend
cp .env.example .env
```

**Frontend (.env):**
```bash
cd frontend
cp .env.example .env
```

---

## Database Configuration

### Option 1: MongoDB Atlas (Recommended for Production)

1. **Create MongoDB Atlas Account**
   - Visit [MongoDB Atlas](https://cloud.mongodb.com)
   - Create a new cluster
   - Configure network access (add your IP/0.0.0.0/0 for development)

2. **Get Connection String**
   ```
   mongodb+srv://username:password@cluster.mongodb.net/legaldoc?retryWrites=true&w=majority
   ```

3. **Create Database and Collections**
   ```javascript
   // Connect via MongoDB Compass or mongo shell
   use legaldoc
   
   // Collections will be created automatically by Mongoose
   // Initial admin user will be created on first backend startup
   ```

### Option 2: Local MongoDB

1. **Install MongoDB**
   ```bash
   # Ubuntu/Debian
   sudo apt-get install mongodb
   
   # macOS
   brew install mongodb-community
   
   # Windows - Download from mongodb.com
   ```

2. **Start MongoDB**
   ```bash
   sudo systemctl start mongod  # Linux
   brew services start mongodb-community  # macOS
   ```

3. **Initialize Database**
   ```bash
   cd backend
   node scripts/init-db.js
   ```

---

## Google Cloud Services Setup

### 1. Create Google Cloud Project

```bash
# Install gcloud CLI first
gcloud auth login
gcloud projects create legaldoc-simplifier --name="LegalDoc Simplifier"
gcloud config set project legaldoc-simplifier
```

### 2. Enable Required APIs

```bash
gcloud services enable \
  storage.googleapis.com \
  documentai.googleapis.com \
  aiplatform.googleapis.com \
  run.googleapis.com \
  cloudbuild.googleapis.com
```

### 3. Create Service Account

```bash
gcloud iam service-accounts create legaldoc-service \
  --display-name="LegalDoc Service Account"

gcloud projects add-iam-policy-binding legaldoc-simplifier \
  --member="serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

gcloud projects add-iam-policy-binding legaldoc-simplifier \
  --member="serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com" \
  --role="roles/documentai.apiUser"

gcloud projects add-iam-policy-binding legaldoc-simplifier \
  --member="serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com" \
  --role="roles/aiplatform.user"
```

### 4. Create and Download Service Account Key

```bash
gcloud iam service-accounts keys create ./google-service-key.json \
  --iam-account=legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com
```

### 5. Create Google Cloud Storage Bucket

```bash
gsutil mb gs://legaldoc-documents-bucket
gsutil versioning set on gs://legaldoc-documents-bucket

# Set bucket permissions
gsutil iam ch serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com:objectAdmin gs://legaldoc-documents-bucket
```

### 6. Setup Document AI Processor

```bash
# Create Document AI processor (replace LOCATION with your region)
gcloud documentai processors create \
  --location=us \
  --display-name="Legal Document Processor" \
  --type=FORM_PARSER_PROCESSOR

# Note the processor ID for environment variables
```

---

## Docker Deployment

### 1. Build Docker Images

**Build All Services:**
```bash
# Build backend
docker build -t legaldoc-backend ./backend

# Build frontend
docker build -t legaldoc-frontend ./frontend
```

### 2. Local Docker Compose Deployment

**Development Environment:**
```bash
docker-compose up -d
```

**Production Environment:**
```bash
docker-compose -f docker-compose.prod.yml up -d
```

### 3. Verify Deployment

```bash
# Check running containers
docker ps

# Check logs
docker-compose logs backend
docker-compose logs frontend

# Test health endpoints
curl http://localhost:5000/api/health
curl http://localhost:3000
```

### 4. Database Initialization

```bash
# Initialize database with default data
docker-compose exec backend npm run init-db
```

---

## Google Cloud Run Deployment

### 1. Build and Push Images to Container Registry

```bash
# Configure Docker for GCR
gcloud auth configure-docker

# Tag and push backend
docker tag legaldoc-backend gcr.io/legaldoc-simplifier/backend
docker push gcr.io/legaldoc-simplifier/backend

# Tag and push frontend
docker tag legaldoc-frontend gcr.io/legaldoc-simplifier/frontend
docker push gcr.io/legaldoc-simplifier/frontend
```

### 2. Deploy Backend to Cloud Run

```bash
gcloud run deploy legaldoc-backend \
  --image gcr.io/legaldoc-simplifier/backend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 1Gi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 10 \
  --set-env-vars NODE_ENV=production \
  --set-env-vars PORT=8080
```

### 3. Deploy Frontend to Cloud Run

```bash
gcloud run deploy legaldoc-frontend \
  --image gcr.io/legaldoc-simplifier/frontend \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 5
```

### 4. Configure Environment Variables

```bash
# Backend environment variables
gcloud run services update legaldoc-backend \
  --region us-central1 \
  --update-env-vars MONGODB_URI="your-mongodb-connection-string" \
  --update-env-vars JWT_SECRET="your-jwt-secret" \
  --update-env-vars GOOGLE_CLOUD_PROJECT_ID="legaldoc-simplifier" \
  --update-env-vars GOOGLE_CLOUD_STORAGE_BUCKET="legaldoc-documents-bucket"

# Set service account for backend
gcloud run services update legaldoc-backend \
  --region us-central1 \
  --service-account legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com
```

### 5. Automated Deployment Script

Use the provided deployment scripts:

**Linux/macOS:**
```bash
chmod +x deploy/deploy.sh
./deploy/deploy.sh
```

**Windows PowerShell:**
```powershell
.\deploy\deploy.ps1
```

---

## Local Development Setup

### 1. Start MongoDB

```bash
# Local MongoDB
sudo systemctl start mongod

# Or Docker MongoDB
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

### 2. Start Backend Development Server

```bash
cd backend
npm run dev
```

The backend will start on `http://localhost:5000`

### 3. Start Frontend Development Server

```bash
cd frontend
npm start
```

The frontend will start on `http://localhost:3000`

### 4. Initialize Development Data

```bash
cd backend
npm run seed
```

---

## Environment Variables

### Backend Environment Variables

Create `backend/.env`:

```env
# Server Configuration
NODE_ENV=production
PORT=5000
FRONTEND_URL=https://your-frontend-url.com

# Database
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/legaldoc

# Authentication
JWT_SECRET=your-super-secret-jwt-key-here
JWT_EXPIRE=7d
BCRYPT_ROUNDS=12

# Google Cloud Configuration
GOOGLE_CLOUD_PROJECT_ID=legaldoc-simplifier
GOOGLE_CLOUD_STORAGE_BUCKET=legaldoc-documents-bucket
GOOGLE_CLOUD_REGION=us-central1
GOOGLE_APPLICATION_CREDENTIALS=./google-service-key.json

# Document AI
DOCUMENT_AI_PROCESSOR_ID=your-processor-id
DOCUMENT_AI_LOCATION=us

# Vertex AI
VERTEX_AI_MODEL=text-bison@001
VERTEX_AI_LOCATION=us-central1

# File Upload
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=pdf,doc,docx,txt

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Email (Optional - for notifications)
EMAIL_SERVICE=sendgrid
EMAIL_API_KEY=your-sendgrid-api-key
EMAIL_FROM=noreply@legaldoc-simplifier.com

# Monitoring (Optional)
SENTRY_DSN=your-sentry-dsn
LOG_LEVEL=info
```

### Frontend Environment Variables

Create `frontend/.env`:

```env
# React App Configuration
REACT_APP_API_URL=https://your-backend-url.com/api
REACT_APP_ENVIRONMENT=production

# Feature Flags
REACT_APP_ENABLE_ANALYTICS=true
REACT_APP_ENABLE_CHAT=true
REACT_APP_ENABLE_NOTIFICATIONS=true

# File Upload
REACT_APP_MAX_FILE_SIZE=10485760
REACT_APP_ALLOWED_EXTENSIONS=.pdf,.doc,.docx,.txt

# Analytics (Optional)
REACT_APP_GOOGLE_ANALYTICS_ID=GA-XXXXXXXXX

# Error Tracking (Optional)
REACT_APP_SENTRY_DSN=your-sentry-dsn
```

---

## Health Checks & Monitoring

### Health Check Endpoints

**Backend Health Check:**
```
GET /api/health
```

Response:
```json
{
  "status": "healthy",
  "timestamp": "2025-09-19T12:00:00.000Z",
  "services": {
    "database": "connected",
    "storage": "connected",
    "documentai": "available"
  },
  "version": "1.0.0"
}
```

**Frontend Health Check:**
```
GET /health
```

### Monitoring Setup

1. **Cloud Monitoring Dashboard**
   ```bash
   # Enable monitoring
   gcloud services enable monitoring.googleapis.com
   
   # Create custom metrics for document processing
   gcloud logging metrics create document_processing_duration \
     --description="Document processing duration" \
     --log-filter='resource.type="cloud_run_revision" AND textPayload:"Processing completed"'
   ```

2. **Alerting Policies**
   ```bash
   # Create alerting policy for high error rates
   gcloud alpha monitoring policies create --policy-from-file=monitoring/error-rate-policy.yaml
   ```

3. **Log Aggregation**
   ```bash
   # View application logs
   gcloud logs read "resource.type=cloud_run_revision" --limit=50
   
   # Filter by severity
   gcloud logs read "resource.type=cloud_run_revision AND severity>=ERROR" --limit=20
   ```

---

## SSL/TLS Configuration

### 1. Custom Domain Setup

```bash
# Map custom domain to Cloud Run service
gcloud run domain-mappings create --service legaldoc-frontend --domain api.your-domain.com --region us-central1
gcloud run domain-mappings create --service legaldoc-backend --domain your-domain.com --region us-central1
```

### 2. SSL Certificate

Cloud Run automatically provisions SSL certificates for custom domains. For additional security:

```bash
# Force HTTPS redirects (handled automatically by Cloud Run)
# Ensure CORS configuration includes HTTPS origins only
```

---

## Database Backup & Recovery

### 1. MongoDB Atlas Backup

MongoDB Atlas provides automatic backups. For additional backups:

```bash
# Export database
mongodump --uri="mongodb+srv://username:password@cluster.mongodb.net/legaldoc" --out=./backup

# Import database
mongorestore --uri="mongodb+srv://username:password@cluster.mongodb.net/legaldoc" ./backup/legaldoc
```

### 2. Automated Backup Script

```bash
#!/bin/bash
# backup.sh
DATE=$(date +%Y%m%d_%H%M%S)
mongodump --uri="$MONGODB_URI" --out="./backups/backup_$DATE"
gsutil -m cp -r "./backups/backup_$DATE" "gs://legaldoc-backups/"
```

---

## Performance Optimization

### 1. Database Indexing

```javascript
// Run in MongoDB shell
db.documents.createIndex({ "userId": 1, "uploadDate": -1 })
db.documents.createIndex({ "status": 1 })
db.documents.createIndex({ "tags": 1 })
db.clauses.createIndex({ "documentId": 1, "type": 1 })
db.users.createIndex({ "email": 1 }, { unique: true })
```

### 2. CDN Configuration

```bash
# Enable Cloud CDN for static assets
gcloud compute backend-services update legaldoc-frontend-backend \
  --enable-cdn \
  --cache-mode=CACHE_ALL_STATIC
```

### 3. Caching Strategy

```javascript
// Redis configuration for session storage
const redis = require('redis');
const client = redis.createClient({
  url: process.env.REDIS_URL
});
```

---

## Security Configuration

### 1. Network Security

```bash
# Configure VPC for enhanced security
gcloud compute networks create legaldoc-vpc --subnet-mode=custom

# Create subnet
gcloud compute networks subnets create legaldoc-subnet \
  --network=legaldoc-vpc \
  --range=10.0.0.0/24 \
  --region=us-central1
```

### 2. Identity and Access Management

```yaml
# iam-policy.yaml
bindings:
- members:
  - serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com
  role: roles/storage.objectAdmin
- members:
  - serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com
  role: roles/documentai.apiUser
```

### 3. Secrets Management

```bash
# Store secrets in Google Secret Manager
echo "your-jwt-secret" | gcloud secrets create jwt-secret --data-file=-
echo "your-mongodb-uri" | gcloud secrets create mongodb-uri --data-file=-

# Grant access to service account
gcloud secrets add-iam-policy-binding jwt-secret \
  --member="serviceAccount:legaldoc-service@legaldoc-simplifier.iam.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

---

## Troubleshooting

### Common Issues

1. **Build Failures**
   ```bash
   # Clear Docker cache
   docker system prune -f
   
   # Rebuild with no cache
   docker build --no-cache -t legaldoc-backend ./backend
   ```

2. **Database Connection Issues**
   ```bash
   # Test MongoDB connection
   node -e "
   const mongoose = require('mongoose');
   mongoose.connect(process.env.MONGODB_URI)
     .then(() => console.log('Connected'))
     .catch(err => console.error('Error:', err));
   "
   ```

3. **Google Cloud Authentication**
   ```bash
   # Re-authenticate
   gcloud auth login
   gcloud auth application-default login
   
   # Check service account
   gcloud auth list
   ```

4. **Memory Issues**
   ```bash
   # Increase Cloud Run memory
   gcloud run services update legaldoc-backend \
     --memory 2Gi \
     --region us-central1
   ```

### Debug Commands

```bash
# Check Cloud Run logs
gcloud run services logs read legaldoc-backend --region us-central1

# Check container logs
docker logs container-name

# Test API endpoints
curl -H "Authorization: Bearer $TOKEN" https://api.your-domain.com/api/health

# Check database status
docker exec -it mongodb mongo --eval "db.adminCommand('ismaster')"
```

### Performance Monitoring

```bash
# Monitor resource usage
docker stats

# Check Cloud Run metrics
gcloud run services describe legaldoc-backend --region us-central1

# Database performance
mongo --eval "db.stats()"
```

---

## CI/CD Pipeline

### GitHub Actions Workflow

Create `.github/workflows/deploy.yml`:

```yaml
name: Deploy to Cloud Run

on:
  push:
    branches: [main]

jobs:
  deploy:
    runs-on: ubuntu-latest
    
    steps:
    - uses: actions/checkout@v3
    
    - name: Setup Cloud SDK
      uses: google-github-actions/setup-gcloud@v1
      with:
        project_id: ${{ secrets.GCP_PROJECT_ID }}
        service_account_key: ${{ secrets.GCP_SA_KEY }}
        export_default_credentials: true
    
    - name: Build and Deploy Backend
      run: |
        gcloud builds submit --tag gcr.io/${{ secrets.GCP_PROJECT_ID }}/backend ./backend
        gcloud run deploy legaldoc-backend \
          --image gcr.io/${{ secrets.GCP_PROJECT_ID }}/backend \
          --platform managed \
          --region us-central1 \
          --allow-unauthenticated
    
    - name: Build and Deploy Frontend
      run: |
        gcloud builds submit --tag gcr.io/${{ secrets.GCP_PROJECT_ID }}/frontend ./frontend
        gcloud run deploy legaldoc-frontend \
          --image gcr.io/${{ secrets.GCP_PROJECT_ID }}/frontend \
          --platform managed \
          --region us-central1 \
          --allow-unauthenticated
```

---

## Maintenance

### Regular Maintenance Tasks

1. **Update Dependencies**
   ```bash
   # Check for outdated packages
   npm outdated
   
   # Update packages
   npm update
   ```

2. **Database Maintenance**
   ```bash
   # Compact database
   mongo --eval "db.runCommand({compact: 'documents'})"
   
   # Rebuild indexes
   mongo --eval "db.documents.reIndex()"
   ```

3. **Log Rotation**
   ```bash
   # Configure log rotation
   docker run --log-driver=json-file --log-opt max-size=10m --log-opt max-file=3
   ```

4. **Security Updates**
   ```bash
   # Audit dependencies
   npm audit
   
   # Fix vulnerabilities
   npm audit fix
   ```

---

## Support & Resources

- **Documentation**: https://docs.legaldoc-simplifier.com
- **API Reference**: [API.md](./API.md)
- **Docker Guide**: [DOCKER.md](./DOCKER.md)
- **Support**: support@legaldoc-simplifier.com
- **Status Page**: https://status.legaldoc-simplifier.com

---

**Last Updated**: September 19, 2025  
**Version**: 1.0.0