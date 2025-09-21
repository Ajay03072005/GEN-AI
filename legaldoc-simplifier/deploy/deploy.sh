#!/bin/bash

# LegalDoc Simplifier - Google Cloud Run Deployment Script
# This script automates the deployment of both frontend and backend to Google Cloud Run

set -e

# Configuration variables (modify these according to your setup)
PROJECT_ID=${GOOGLE_CLOUD_PROJECT_ID:-"your-project-id"}
REGION=${GOOGLE_CLOUD_REGION:-"us-central1"}
BACKEND_SERVICE_NAME="legaldoc-backend"
FRONTEND_SERVICE_NAME="legaldoc-frontend"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Logging function
log() {
    echo -e "${BLUE}[$(date +'%Y-%m-%d %H:%M:%S')]${NC} $1"
}

error() {
    echo -e "${RED}[ERROR]${NC} $1"
    exit 1
}

success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

# Check prerequisites
check_prerequisites() {
    log "Checking prerequisites..."
    
    if ! command -v gcloud &> /dev/null; then
        error "gcloud CLI is not installed. Please install it from https://cloud.google.com/sdk"
    fi
    
    if ! command -v docker &> /dev/null; then
        error "Docker is not installed. Please install it from https://docker.com"
    fi
    
    # Check if user is authenticated
    if ! gcloud auth list --filter=status:ACTIVE --format="value(account)" | grep -q .; then
        error "Not authenticated with gcloud. Run 'gcloud auth login'"
    fi
    
    success "Prerequisites check passed"
}

# Set project and enable APIs
setup_project() {
    log "Setting up Google Cloud project..."
    
    gcloud config set project $PROJECT_ID
    
    # Enable required APIs
    log "Enabling required APIs..."
    gcloud services enable \
        cloudbuild.googleapis.com \
        run.googleapis.com \
        containerregistry.googleapis.com \
        artifactregistry.googleapis.com \
        documentai.googleapis.com \
        aiplatform.googleapis.com \
        storage.googleapis.com \
        secretmanager.googleapis.com
    
    success "Project setup completed"
}

# Build and push Docker images
build_and_push() {
    log "Building and pushing Docker images..."
    
    # Build backend
    log "Building backend image..."
    cd backend
    gcloud builds submit --tag gcr.io/$PROJECT_ID/$BACKEND_SERVICE_NAME:latest .
    cd ..
    
    # Build frontend
    log "Building frontend image..."
    cd frontend
    gcloud builds submit --tag gcr.io/$PROJECT_ID/$FRONTEND_SERVICE_NAME:latest .
    cd ..
    
    success "Images built and pushed successfully"
}

# Create secrets
create_secrets() {
    log "Creating secrets..."
    
    # Check if .env files exist
    if [[ ! -f backend/.env ]]; then
        warning "backend/.env not found. Please create it from backend/.env.example"
        return
    fi
    
    # Create secrets from .env file
    while IFS='=' read -r key value; do
        # Skip comments and empty lines
        [[ $key =~ ^#.*$ ]] && continue
        [[ -z "$key" ]] && continue
        
        # Remove quotes if present
        value=$(echo $value | sed 's/^"//;s/"$//')
        
        # Create secret
        echo -n "$value" | gcloud secrets create legaldoc-$(echo $key | tr '[:upper:]' '[:lower:]' | tr '_' '-') --data-file=- --quiet || true
    done < backend/.env
    
    success "Secrets created"
}

# Deploy services
deploy_services() {
    log "Deploying services to Cloud Run..."
    
    # Replace PROJECT_ID in deployment files
    sed -i.bak "s/PROJECT_ID/$PROJECT_ID/g" deploy/backend-cloudrun.yaml
    sed -i.bak "s/PROJECT_ID/$PROJECT_ID/g" deploy/frontend-cloudrun.yaml
    
    # Deploy backend
    log "Deploying backend service..."
    gcloud run services replace deploy/backend-cloudrun.yaml --region=$REGION
    
    # Get backend URL
    BACKEND_URL=$(gcloud run services describe $BACKEND_SERVICE_NAME --region=$REGION --format="value(status.url)")
    
    # Update frontend with backend URL
    sed -i.bak "s|https://legaldoc-backend-HASH-uc.a.run.app|$BACKEND_URL|g" deploy/frontend-cloudrun.yaml
    
    # Deploy frontend
    log "Deploying frontend service..."
    gcloud run services replace deploy/frontend-cloudrun.yaml --region=$REGION
    
    # Get frontend URL
    FRONTEND_URL=$(gcloud run services describe $FRONTEND_SERVICE_NAME --region=$REGION --format="value(status.url)")
    
    success "Services deployed successfully"
    success "Backend URL: $BACKEND_URL"
    success "Frontend URL: $FRONTEND_URL"
}

# Configure IAM
configure_iam() {
    log "Configuring IAM permissions..."
    
    # Allow public access to frontend
    gcloud run services add-iam-policy-binding $FRONTEND_SERVICE_NAME \
        --member="allUsers" \
        --role="roles/run.invoker" \
        --region=$REGION
    
    # Allow frontend to access backend
    gcloud run services add-iam-policy-binding $BACKEND_SERVICE_NAME \
        --member="allUsers" \
        --role="roles/run.invoker" \
        --region=$REGION
    
    success "IAM configuration completed"
}

# Main deployment function
main() {
    log "Starting LegalDoc Simplifier deployment..."
    
    check_prerequisites
    setup_project
    build_and_push
    create_secrets
    deploy_services
    configure_iam
    
    success "🎉 Deployment completed successfully!"
    success "🌐 Your application is now live at: $(gcloud run services describe $FRONTEND_SERVICE_NAME --region=$REGION --format="value(status.url)")"
}

# Handle script arguments
case "$1" in
    build)
        check_prerequisites
        build_and_push
        ;;
    deploy)
        deploy_services
        ;;
    secrets)
        create_secrets
        ;;
    iam)
        configure_iam
        ;;
    *)
        main
        ;;
esac