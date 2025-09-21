# Backend Dockerfile for LegalDoc Simplifier
FROM node:18-alpine AS base

# Set working directory
WORKDIR /app

# Install dependencies for building native modules
RUN apk add --no-cache \
    python3 \
    make \
    g++ \
    cairo-dev \
    jpeg-dev \
    pango-dev \
    musl-dev \
    giflib-dev \
    pixman-dev \
    pangomm-dev \
    libjpeg-turbo-dev \
    freetype-dev

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production && npm cache clean --force

# Copy source code
COPY . .

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S backend -u 1001

# Create necessary directories and set permissions
RUN mkdir -p logs uploads temp && \
    chown -R backend:nodejs /app

# Switch to non-root user
USER backend

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "const http = require('http'); const options = { host: 'localhost', port: process.env.PORT || 3001, path: '/api/health', timeout: 2000 }; http.get(options, (res) => { if (res.statusCode === 200) process.exit(0); else process.exit(1); }).on('error', () => process.exit(1));"

# Expose port
EXPOSE 3001

# Start the application
CMD ["npm", "start"]

# Multi-stage build for production
FROM base AS production

ENV NODE_ENV=production

# Copy only production files
COPY --chown=backend:nodejs package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY --chown=backend:nodejs . .

CMD ["npm", "start"]