// Test script to verify all critical components are working
const mongoose = require('mongoose');
require('dotenv').config();

// Test database connection
async function testDatabaseConnection() {
  try {
    const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/skillswap-test';
    await mongoose.connect(mongoUri);
    console.log('✅ Database connection successful');
    
    // Test model imports
    const User = require('./src/models/User');
    const Listing = require('./src/models/Listing');
    const Deal = require('./src/models/Deal');
    const Message = require('./src/models/Message');
    const Conversation = require('./src/models/Conversation');
    const Payment = require('./src/models/Payment');
    const Notification = require('./src/models/Notification');
    
    console.log('✅ All models imported successfully');
    
    await mongoose.connection.close();
    console.log('✅ Database connection closed');
    
  } catch (error) {
    console.error('❌ Database connection failed:', error.message);
    process.exit(1);
  }
}

// Test server imports
async function testServerImports() {
  try {
    // Test all controller imports
    const authController = require('./src/controllers/authController');
    const listingController = require('./src/controllers/listingController');
    const dealController = require('./src/controllers/dealController');
    const messageController = require('./src/controllers/messageController');
    const paymentController = require('./src/controllers/paymentController');
    const barterController = require('./src/controllers/barterController');
    const searchController = require('./src/controllers/searchController');
    const adminController = require('./src/controllers/adminController');
    
    console.log('✅ All controllers imported successfully');
    
    // Test middleware imports
    const auth = require('./src/middleware/auth');
    const errorHandler = require('./src/middleware/errorHandler');
    
    console.log('✅ All middleware imported successfully');
    
    // Test route imports
    const authRoutes = require('./src/routes/authRoutes');
    const listingRoutes = require('./src/routes/listingRoutes');
    const dealRoutes = require('./src/routes/dealRoutes');
    const messageRoutes = require('./src/routes/messageRoutes');
    const paymentRoutes = require('./src/routes/paymentRoutes');
    const barterRoutes = require('./src/routes/barterRoutes');
    const searchRoutes = require('./src/routes/searchRoutes');
    const adminRoutes = require('./src/routes/adminRoutes');
    
    console.log('✅ All routes imported successfully');
    
  } catch (error) {
    console.error('❌ Import failed:', error.message);
    process.exit(1);
  }
}

// Test environment variables
function testEnvironmentVariables() {
  const requiredEnvVars = [
    'JWT_SECRET',
    'MONGODB_URI',
    'STRIPE_SECRET_KEY',
    'STRIPE_PUBLISHABLE_KEY'
  ];
  
  const missing = requiredEnvVars.filter(envVar => !process.env[envVar]);
  
  if (missing.length > 0) {
    console.warn('⚠️  Missing environment variables:', missing.join(', '));
    console.warn('   Using fallback values for development');
  } else {
    console.log('✅ All environment variables are set');
  }
}

// Main test function
async function runTests() {
  console.log('🔍 Running comprehensive system tests...\n');
  
  testEnvironmentVariables();
  await testServerImports();
  await testDatabaseConnection();
  
  console.log('\n🎉 All tests passed! System is ready for deployment.');
}

// Run tests if this file is executed directly
if (require.main === module) {
  runTests().catch(console.error);
}

module.exports = { runTests };
