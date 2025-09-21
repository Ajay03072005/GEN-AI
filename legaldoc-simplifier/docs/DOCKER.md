# Docker Configuration Documentation

This document provides comprehensive information about the Docker setup for LegalDoc Simplifier.

## 📁 File Structure

```
legaldoc-simplifier/
├── backend/
│   └── Dockerfile                 # Backend container configuration
├── frontend/
│   ├── Dockerfile                 # Frontend container configuration
│   └── docker/
│       └── nginx.conf            # Nginx configuration for production
├── deploy/
│   ├── backend-cloudrun.yaml     # Google Cloud Run backend config
│   ├── frontend-cloudrun.yaml    # Google Cloud Run frontend config
│   ├── deploy.sh                 # Bash deployment script
│   └── deploy.ps1                # PowerShell deployment script
├── db/
│   └── init-mongo.js             # MongoDB initialization script
├── docker-compose.yml            # Development environment
└── docker-compose.prod.yml       # Production environment
```

## 🐳 Docker Images

### Backend Image
- **Base**: `node:18-alpine`
- **Multi-stage build**: Development and production targets
- **Security**: Non-root user, minimal attack surface
- **Health checks**: Built-in health monitoring
- **Size**: ~200MB (optimized with Alpine Linux)

### Frontend Image
- **Development**: `node:18-alpine` with hot reloading
- **Production**: `nginx:alpine` serving static build
- **Multi-stage build**: Build → Static file serving
- **Security**: Non-root nginx, custom configuration
- **Size**: ~50MB (production), ~400MB (development)

## 🚀 Quick Start

### Development Environment

1. **Prerequisites**:
   ```bash
   # Required tools
   docker --version          # Docker 20.10+
   docker-compose --version  # Docker Compose 2.0+
   ```

2. **Environment Setup**:
   ```bash
   # Copy environment files
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   
   # Edit environment variables
   nano backend/.env
   nano frontend/.env
   ```

3. **Start Development Environment**:
   ```bash
   # Start all services
   docker-compose up -d
   
   # View logs
   docker-compose logs -f
   
   # Check service status
   docker-compose ps
   ```

4. **Access Services**:
   - Frontend: http://localhost:3000
   - Backend API: http://localhost:3001
   - MongoDB: localhost:27017
   - Redis: localhost:6379

### Production Deployment

1. **Local Production Build**:
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

2. **Google Cloud Run Deployment**:
   ```bash
   # Using bash (Linux/macOS)
   ./deploy/deploy.sh
   
   # Using PowerShell (Windows)
   .\deploy\deploy.ps1
   ```

## 🔧 Configuration Details

### Environment Variables

#### Backend (.env)
```bash
# Core Configuration
NODE_ENV=production
PORT=3001
MONGODB_URI=mongodb://admin:password123@mongodb:27017/legaldoc-simplifier

# Security
JWT_SECRET=your-super-secret-jwt-key
JWT_EXPIRES_IN=7d
BCRYPT_ROUNDS=12

# Google Cloud
GOOGLE_CLOUD_PROJECT_ID=your-project-id
GOOGLE_CLOUD_STORAGE_BUCKET=your-bucket
GOOGLE_APPLICATION_CREDENTIALS=/app/config/service-account.json

# File Upload
MAX_FILE_SIZE=10485760
ALLOWED_FILE_TYPES=pdf,docx,doc,txt,png,jpg,jpeg
```

#### Frontend (.env)
```bash
# API Configuration
REACT_APP_API_URL=http://localhost:3001/api
REACT_APP_ENVIRONMENT=production

# Feature Flags
REACT_APP_ENABLE_TEXT_TO_SPEECH=true
REACT_APP_ENABLE_MULTILINGUAL=true
REACT_APP_ENABLE_CHAT=true
REACT_APP_ENABLE_RISK_RADAR=true
```

### Database Configuration

#### MongoDB
- **Image**: `mongo:7-jammy`
- **Authentication**: Enabled with admin user
- **Persistence**: Volume mounted for data persistence
- **Initialization**: Automatic schema and index creation
- **Backup**: Scheduled backups in production

#### Redis (Optional)
- **Image**: `redis:7-alpine`
- **Purpose**: Session storage and caching
- **Persistence**: Volume mounted for data persistence
- **Configuration**: Optimized for development

### Network Configuration

#### Development Network
- **Name**: `legaldoc-network`
- **Driver**: bridge
- **Subnet**: 172.20.0.0/16
- **DNS**: Automatic service discovery

#### Production Network
- **Name**: `legaldoc-network`
- **Driver**: bridge
- **Subnet**: 172.21.0.0/16
- **Security**: Isolated container communication

## 🔒 Security Features

### Container Security
- **Non-root users**: All containers run as non-root
- **Read-only filesystems**: Where applicable
- **Minimal base images**: Alpine Linux for smaller attack surface
- **Security scanning**: Automated vulnerability scanning
- **Secrets management**: No hardcoded credentials

### Network Security
- **Isolated networks**: Services communicate on private networks
- **No exposed internal ports**: Only necessary ports exposed
- **TLS encryption**: HTTPS in production
- **CORS configuration**: Proper cross-origin request handling

### Production Security
- **Service accounts**: Dedicated IAM service accounts
- **Secret management**: Google Secret Manager integration
- **Resource limits**: CPU and memory constraints
- **Health monitoring**: Automated health checks

## 📊 Monitoring & Logging

### Health Checks
```yaml
# Backend health check
healthcheck:
  test: ["CMD", "node", "-e", "...health check script..."]
  interval: 30s
  timeout: 3s
  retries: 3
  start_period: 5s

# Frontend health check
healthcheck:
  test: ["CMD", "wget", "--spider", "http://localhost:3000/health"]
  interval: 30s
  timeout: 3s
  retries: 3
```

### Logging Configuration
- **Backend**: Winston logger with JSON format
- **Frontend**: Nginx access and error logs
- **Database**: MongoDB slow query logging
- **Container logs**: Centralized logging with Docker

### Metrics Collection
- **Resource usage**: CPU, memory, disk, network
- **Application metrics**: Request count, response time, error rate
- **Custom metrics**: Business-specific measurements

## 🚀 Deployment Strategies

### Development Deployment
```bash
# Quick development setup
docker-compose up -d

# Rebuild specific service
docker-compose build backend
docker-compose up -d backend

# Scale services
docker-compose up -d --scale backend=3
```

### Staging Deployment
```bash
# Production-like environment
docker-compose -f docker-compose.prod.yml up -d

# Run tests
docker-compose exec backend npm test
docker-compose exec frontend npm test
```

### Production Deployment

#### Google Cloud Run
```bash
# Automated deployment
./deploy/deploy.sh

# Manual deployment steps
gcloud builds submit --tag gcr.io/$PROJECT_ID/legaldoc-backend backend/
gcloud run deploy legaldoc-backend \
  --image gcr.io/$PROJECT_ID/legaldoc-backend \
  --region us-central1 \
  --allow-unauthenticated
```

#### Traditional VPS/Cloud
```bash
# Using production compose file
docker-compose -f docker-compose.prod.yml up -d

# With external load balancer
docker-compose -f docker-compose.prod.yml up -d backend frontend
```

## 🔧 Maintenance & Troubleshooting

### Common Commands
```bash
# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Restart services
docker-compose restart backend
docker-compose restart frontend

# Update services
docker-compose pull
docker-compose up -d

# Clean up
docker-compose down
docker system prune -a
```

### Troubleshooting

#### Backend Issues
```bash
# Check backend logs
docker-compose logs backend

# Access backend container
docker-compose exec backend sh

# Test database connection
docker-compose exec backend npm run test:db
```

#### Frontend Issues
```bash
# Check frontend logs
docker-compose logs frontend

# Rebuild frontend
docker-compose build frontend
docker-compose up -d frontend

# Access nginx container
docker-compose exec frontend sh
```

#### Database Issues
```bash
# Check MongoDB logs
docker-compose logs mongodb

# Access MongoDB shell
docker-compose exec mongodb mongosh

# Backup database
docker-compose exec mongodb mongodump --out /data/backup
```

### Performance Optimization

#### Resource Limits
```yaml
# Production resource limits
deploy:
  resources:
    limits:
      cpus: '1.0'
      memory: 1G
    reservations:
      cpus: '0.5'
      memory: 512M
```

#### Caching Strategy
- **Frontend**: Static asset caching with nginx
- **Backend**: Redis caching for API responses
- **Database**: Query optimization and indexing

## 📋 Checklists

### Pre-Deployment Checklist
- [ ] Environment variables configured
- [ ] Secrets properly managed
- [ ] Database backups configured
- [ ] SSL certificates in place
- [ ] Health checks working
- [ ] Monitoring set up
- [ ] Load testing completed
- [ ] Security scan passed

### Post-Deployment Checklist
- [ ] Services responding correctly
- [ ] Database connections working
- [ ] File uploads functioning
- [ ] Authentication working
- [ ] Email notifications working
- [ ] Monitoring alerts configured
- [ ] Backup procedures tested
- [ ] Documentation updated

## 🆘 Support

### Getting Help
- **Documentation**: This file and inline comments
- **Logs**: Check container logs for error details
- **Monitoring**: Use health check endpoints
- **Community**: GitHub issues and discussions

### Emergency Procedures
1. **Service Down**: Check logs, restart containers
2. **Database Issues**: Restore from backup
3. **Security Breach**: Rotate secrets, check logs
4. **Performance Issues**: Scale containers, check resources

This documentation provides a comprehensive guide for managing the Docker infrastructure of LegalDoc Simplifier. Keep it updated as the system evolves.