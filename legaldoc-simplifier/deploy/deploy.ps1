# LegalDoc Simplifier - Google Cloud Run Deployment Script (PowerShell)
# This script automates the deployment of both frontend and backend to Google Cloud Run

param(
    [string]$Action = "deploy",
    [string]$ProjectId = $env:GOOGLE_CLOUD_PROJECT_ID,
    [string]$Region = "us-central1"
)

# Configuration
$BackendServiceName = "legaldoc-backend"
$FrontendServiceName = "legaldoc-frontend"

# Logging functions
function Write-Log {
    param([string]$Message)
    Write-Host "[$(Get-Date -Format 'yyyy-MM-dd HH:mm:ss')] $Message" -ForegroundColor Blue
}

function Write-Error-Log {
    param([string]$Message)
    Write-Host "[ERROR] $Message" -ForegroundColor Red
    exit 1
}

function Write-Success {
    param([string]$Message)
    Write-Host "[SUCCESS] $Message" -ForegroundColor Green
}

function Write-Warning-Log {
    param([string]$Message)
    Write-Host "[WARNING] $Message" -ForegroundColor Yellow
}

# Check prerequisites
function Test-Prerequisites {
    Write-Log "Checking prerequisites..."
    
    if (!(Get-Command gcloud -ErrorAction SilentlyContinue)) {
        Write-Error-Log "gcloud CLI is not installed. Please install it from https://cloud.google.com/sdk"
    }
    
    if (!(Get-Command docker -ErrorAction SilentlyContinue)) {
        Write-Error-Log "Docker is not installed. Please install it from https://docker.com"
    }
    
    # Check authentication
    $authAccount = gcloud auth list --filter=status:ACTIVE --format="value(account)" 2>$null
    if (-not $authAccount) {
        Write-Error-Log "Not authenticated with gcloud. Run 'gcloud auth login'"
    }
    
    Write-Success "Prerequisites check passed"
}

# Setup project
function Initialize-Project {
    Write-Log "Setting up Google Cloud project..."
    
    if (-not $ProjectId) {
        Write-Error-Log "Project ID not specified. Set GOOGLE_CLOUD_PROJECT_ID environment variable or use -ProjectId parameter"
    }
    
    gcloud config set project $ProjectId
    
    Write-Log "Enabling required APIs..."
    $apis = @(
        "cloudbuild.googleapis.com",
        "run.googleapis.com",
        "containerregistry.googleapis.com",
        "artifactregistry.googleapis.com",
        "documentai.googleapis.com",
        "aiplatform.googleapis.com",
        "storage.googleapis.com",
        "secretmanager.googleapis.com"
    )
    
    foreach ($api in $apis) {
        gcloud services enable $api
    }
    
    Write-Success "Project setup completed"
}

# Build and push images
function Build-AndPushImages {
    Write-Log "Building and pushing Docker images..."
    
    # Build backend
    Write-Log "Building backend image..."
    Set-Location backend
    gcloud builds submit --tag "gcr.io/$ProjectId/$BackendServiceName`:latest" .
    Set-Location ..
    
    # Build frontend
    Write-Log "Building frontend image..."
    Set-Location frontend
    gcloud builds submit --tag "gcr.io/$ProjectId/$FrontendServiceName`:latest" .
    Set-Location ..
    
    Write-Success "Images built and pushed successfully"
}

# Create secrets
function New-Secrets {
    Write-Log "Creating secrets..."
    
    $envFile = "backend\.env"
    if (-not (Test-Path $envFile)) {
        Write-Warning-Log "$envFile not found. Please create it from backend\.env.example"
        return
    }
    
    Get-Content $envFile | ForEach-Object {
        if ($_ -match '^([^#][^=]*?)=(.*)$') {
            $key = $matches[1].Trim()
            $value = $matches[2].Trim() -replace '^"(.*)"$', '$1'
            
            $secretName = "legaldoc-$($key.ToLower() -replace '_', '-')"
            
            try {
                $value | gcloud secrets create $secretName --data-file=- --quiet 2>$null
                Write-Log "Created secret: $secretName"
            }
            catch {
                Write-Log "Secret $secretName already exists or failed to create"
            }
        }
    }
    
    Write-Success "Secrets processed"
}

# Deploy services
function Deploy-Services {
    Write-Log "Deploying services to Cloud Run..."
    
    # Replace PROJECT_ID in deployment files
    $backendConfig = Get-Content "deploy\backend-cloudrun.yaml" -Raw
    $backendConfig = $backendConfig -replace "PROJECT_ID", $ProjectId
    $backendConfig | Set-Content "deploy\backend-cloudrun-temp.yaml"
    
    $frontendConfig = Get-Content "deploy\frontend-cloudrun.yaml" -Raw
    $frontendConfig = $frontendConfig -replace "PROJECT_ID", $ProjectId
    
    # Deploy backend
    Write-Log "Deploying backend service..."
    gcloud run services replace "deploy\backend-cloudrun-temp.yaml" --region=$Region
    
    # Get backend URL
    $backendUrl = gcloud run services describe $BackendServiceName --region=$Region --format="value(status.url)"
    
    # Update frontend with backend URL
    $frontendConfig = $frontendConfig -replace "https://legaldoc-backend-HASH-uc\.a\.run\.app", $backendUrl
    $frontendConfig | Set-Content "deploy\frontend-cloudrun-temp.yaml"
    
    # Deploy frontend
    Write-Log "Deploying frontend service..."
    gcloud run services replace "deploy\frontend-cloudrun-temp.yaml" --region=$Region
    
    # Get frontend URL
    $frontendUrl = gcloud run services describe $FrontendServiceName --region=$Region --format="value(status.url)"
    
    # Cleanup temp files
    Remove-Item "deploy\backend-cloudrun-temp.yaml" -ErrorAction SilentlyContinue
    Remove-Item "deploy\frontend-cloudrun-temp.yaml" -ErrorAction SilentlyContinue
    
    Write-Success "Services deployed successfully"
    Write-Success "Backend URL: $backendUrl"
    Write-Success "Frontend URL: $frontendUrl"
}

# Configure IAM
function Set-IAMPermissions {
    Write-Log "Configuring IAM permissions..."
    
    # Allow public access to frontend
    gcloud run services add-iam-policy-binding $FrontendServiceName `
        --member="allUsers" `
        --role="roles/run.invoker" `
        --region=$Region
    
    # Allow frontend to access backend
    gcloud run services add-iam-policy-binding $BackendServiceName `
        --member="allUsers" `
        --role="roles/run.invoker" `
        --region=$Region
    
    Write-Success "IAM configuration completed"
}

# Main execution
function Start-Deployment {
    Write-Log "Starting LegalDoc Simplifier deployment..."
    
    Test-Prerequisites
    Initialize-Project
    Build-AndPushImages
    New-Secrets
    Deploy-Services
    Set-IAMPermissions
    
    $frontendUrl = gcloud run services describe $FrontendServiceName --region=$Region --format="value(status.url)"
    Write-Success "🎉 Deployment completed successfully!"
    Write-Success "🌐 Your application is now live at: $frontendUrl"
}

# Handle script actions
switch ($Action.ToLower()) {
    "build" {
        Test-Prerequisites
        Build-AndPushImages
    }
    "deploy" {
        Deploy-Services
    }
    "secrets" {
        New-Secrets
    }
    "iam" {
        Set-IAMPermissions
    }
    "full" {
        Start-Deployment
    }
    default {
        Start-Deployment
    }
}