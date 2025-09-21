// MongoDB initialization script for LegalDoc Simplifier
// This script creates the database and sets up initial collections with indexes

// Switch to the application database
db = db.getSiblingDB('legaldoc-simplifier');

// Create collections and indexes for optimal performance

// Users collection with indexes
db.createCollection('users');
db.users.createIndex({ email: 1 }, { unique: true });
db.users.createIndex({ createdAt: 1 });
db.users.createIndex({ lastLogin: 1 });

// Documents collection with indexes
db.createCollection('documents');
db.documents.createIndex({ userId: 1 });
db.documents.createIndex({ uploadDate: 1 });
db.documents.createIndex({ status: 1 });
db.documents.createIndex({ fileName: 1 });
db.documents.createIndex({ "analysis.riskScore": 1 });
db.documents.createIndex({ "analysis.createdAt": 1 });

// Clauses collection with indexes
db.createCollection('clauses');
db.clauses.createIndex({ documentId: 1 });
db.clauses.createIndex({ type: 1 });
db.clauses.createIndex({ riskLevel: 1 });
db.clauses.createIndex({ position: 1 });

// Analysis history collection with indexes
db.createCollection('analysishistory');
db.analysishistory.createIndex({ documentId: 1 });
db.analysishistory.createIndex({ userId: 1 });
db.analysishistory.createIndex({ createdAt: 1 });
db.analysishistory.createIndex({ analysisType: 1 });

// Chat history collection with indexes
db.createCollection('chathistory');
db.chathistory.createIndex({ documentId: 1 });
db.chathistory.createIndex({ userId: 1 });
db.chathistory.createIndex({ timestamp: 1 });

// Sessions collection for user sessions (optional)
db.createCollection('sessions');
db.sessions.createIndex({ sessionId: 1 }, { unique: true });
db.sessions.createIndex({ userId: 1 });
db.sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Create a default admin user (for development only)
if (db.users.countDocuments() === 0) {
  db.users.insertOne({
    email: 'admin@legaldoc.com',
    password: '$2a$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewfX4OTnr4eoU8w2', // password: admin123
    firstName: 'Admin',
    lastName: 'User',
    role: 'admin',
    isVerified: true,
    preferences: {
      theme: 'light',
      notifications: true,
      language: 'en'
    },
    createdAt: new Date(),
    updatedAt: new Date()
  });
  
  print('✅ Default admin user created (email: admin@legaldoc.com, password: admin123)');
}

print('✅ Database initialization completed');
print('📊 Collections created with optimized indexes');
print('🔒 Security indexes applied for authentication and authorization');
print('⚡ Performance indexes applied for common queries');