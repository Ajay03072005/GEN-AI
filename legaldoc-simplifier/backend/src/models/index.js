const mongoose = require('mongoose');

// Import all models
const User = require('./User');
const Document = require('./Document');
const Clause = require('./Clause');
const History = require('./History');

// Database connection and configuration
const connectDB = async () => {
  try {
    const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/legaldoc-simplifier';
    
    // Connection options
    const options = {
      useNewUrlParser: true,
      useUnifiedTopology: true,
      maxPoolSize: 10, // Maintain up to 10 socket connections
      serverSelectionTimeoutMS: 5000, // Keep trying to send operations for 5 seconds
      socketTimeoutMS: 45000, // Close sockets after 45 seconds of inactivity
      family: 4, // Use IPv4, skip trying IPv6
      bufferMaxEntries: 0, // Disable mongoose buffering
      bufferCommands: false, // Disable mongoose buffering
    };

    const conn = await mongoose.connect(mongoURI, options);
    
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });

    mongoose.connection.on('reconnected', () => {
      console.log('MongoDB reconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      console.log('MongoDB connection closed through app termination');
      process.exit(0);
    });

    return conn;
  } catch (error) {
    console.error('MongoDB connection failed:', error);
    process.exit(1);
  }
};

// Database seeding functions
const seedDatabase = async () => {
  try {
    console.log('Starting database seeding...');
    
    // Check if data already exists
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Database already contains data. Skipping seed.');
      return;
    }

    // Create admin user
    const adminUser = new User({
      name: 'Admin User',
      email: 'admin@legaldoc.com',
      password: 'Admin123!@#',
      role: 'admin',
      emailVerified: true,
      termsAccepted: true,
      subscription: {
        plan: 'enterprise',
        monthlyLimit: -1,
      },
    });
    await adminUser.save();
    console.log('Admin user created');

    // Create test user
    const testUser = new User({
      name: 'John Doe',
      email: 'john.doe@example.com',
      password: 'TestUser123!',
      role: 'user',
      emailVerified: true,
      termsAccepted: true,
      preferences: {
        language: 'en',
        notifications: {
          email: true,
          documentAnalysis: true,
          riskAlerts: true,
        },
        textToSpeech: false,
      },
    });
    await testUser.save();
    console.log('Test user created');

    // Create premium test user
    const premiumUser = new User({
      name: 'Jane Smith',
      email: 'jane.smith@example.com',
      password: 'Premium123!',
      role: 'premium',
      emailVerified: true,
      termsAccepted: true,
      subscription: {
        plan: 'premium',
        startDate: new Date(),
        endDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year from now
        monthlyLimit: 200,
      },
    });
    await premiumUser.save();
    console.log('Premium user created');

    console.log('Database seeding completed successfully');
  } catch (error) {
    console.error('Database seeding failed:', error);
    throw error;
  }
};

// Database cleanup functions
const cleanupDatabase = async () => {
  try {
    console.log('Starting database cleanup...');
    
    // Remove old processed documents (older than 1 year for free users)
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    
    const freeUsers = await User.find({ 'subscription.plan': 'free' }).select('_id');
    const freeUserIds = freeUsers.map(user => user._id);
    
    const oldDocuments = await Document.find({
      userId: { $in: freeUserIds },
      createdAt: { $lt: oneYearAgo },
      status: 'analyzed',
    });

    for (const doc of oldDocuments) {
      // Archive old clauses
      await Clause.updateMany(
        { documentId: doc._id },
        { $set: { isActive: false } }
      );
      
      // Archive old history
      await History.updateMany(
        { documentId: doc._id },
        { $set: { isArchived: true } }
      );
      
      // Soft delete document
      await doc.softDelete();
    }

    console.log(`Cleaned up ${oldDocuments.length} old documents`);

    // Remove failed documents older than 30 days
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    
    const failedDocs = await Document.find({
      status: 'failed',
      createdAt: { $lt: thirtyDaysAgo },
    });

    for (const doc of failedDocs) {
      await doc.softDelete();
    }

    console.log(`Cleaned up ${failedDocs.length} failed documents`);

    // Remove orphaned clauses
    const orphanedClauses = await Clause.find({
      documentId: { $nin: await Document.distinct('_id') },
    });

    await Clause.deleteMany({
      _id: { $in: orphanedClauses.map(c => c._id) },
    });

    console.log(`Cleaned up ${orphanedClauses.length} orphaned clauses`);

    // Remove orphaned history entries
    const orphanedHistory = await History.find({
      documentId: { $nin: await Document.distinct('_id') },
    });

    await History.deleteMany({
      _id: { $in: orphanedHistory.map(h => h._id) },
    });

    console.log(`Cleaned up ${orphanedHistory.length} orphaned history entries`);

    console.log('Database cleanup completed successfully');
  } catch (error) {
    console.error('Database cleanup failed:', error);
    throw error;
  }
};

// Database health check
const healthCheck = async () => {
  try {
    const dbState = mongoose.connection.readyState;
    const states = {
      0: 'disconnected',
      1: 'connected',
      2: 'connecting',
      3: 'disconnecting',
    };

    const collections = await mongoose.connection.db.listCollections().toArray();
    const collectionNames = collections.map(c => c.name);

    const stats = await mongoose.connection.db.stats();

    return {
      status: states[dbState],
      database: mongoose.connection.name,
      host: mongoose.connection.host,
      port: mongoose.connection.port,
      collections: collectionNames,
      stats: {
        collections: stats.collections,
        objects: stats.objects,
        dataSize: `${(stats.dataSize / 1024 / 1024).toFixed(2)} MB`,
        storageSize: `${(stats.storageSize / 1024 / 1024).toFixed(2)} MB`,
        indexes: stats.indexes,
        indexSize: `${(stats.indexSize / 1024 / 1024).toFixed(2)} MB`,
      },
    };
  } catch (error) {
    return {
      status: 'error',
      error: error.message,
    };
  }
};

// Model validation
const validateModels = async () => {
  try {
    console.log('Validating database models...');
    
    // Test User model
    const testUser = new User({
      name: 'Test Validation',
      email: 'test@validation.com',
      password: 'ValidTest123!',
      termsAccepted: true,
    });
    await testUser.validate();
    console.log('✓ User model validation passed');

    // Test Document model
    const testDoc = new Document({
      userId: testUser._id,
      filename: 'test-document.pdf',
      originalName: 'test-document.pdf',
      fileType: 'pdf',
      fileSize: 1024,
      mimeType: 'application/pdf',
      cloudStoragePath: 'test/path',
      cloudStorageUrl: 'https://example.com/test',
    });
    await testDoc.validate();
    console.log('✓ Document model validation passed');

    // Test Clause model
    const testClause = new Clause({
      documentId: testDoc._id,
      originalText: 'This is a test clause for validation purposes.',
      plainSummary: 'A test clause.',
      riskScores: {
        financial: 25,
        privacy: 15,
        commitment: 30,
        hiddenFees: 10,
        rightsLost: 20,
      },
      negotiationSuggestion: 'Consider revising this clause.',
      source: {
        startLine: 1,
        endLine: 1,
      },
      confidence: 0.85,
    });
    await testClause.validate();
    console.log('✓ Clause model validation passed');

    // Test History model
    const testHistory = new History({
      userId: testUser._id,
      documentId: testDoc._id,
      sessionId: 'test-session-123',
      query: 'What does this clause mean?',
      response: 'This clause means...',
    });
    await testHistory.validate();
    console.log('✓ History model validation passed');

    console.log('All model validations passed successfully');
    return true;
  } catch (error) {
    console.error('Model validation failed:', error);
    return false;
  }
};

module.exports = {
  connectDB,
  seedDatabase,
  cleanupDatabase,
  healthCheck,
  validateModels,
  models: {
    User,
    Document,
    Clause,
    History,
  },
};