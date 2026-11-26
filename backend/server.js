const app = require('./app');
const connectDB = require('./config/db');
const dotenv = require('dotenv');
const path = require('path');
const { expireDueSubscriptions } = require('./services/subscriptionService');
const { seedSubscriptionPlans } = require('./scripts/seedSubscriptionPlans');
const { seedCategories } = require('./scripts/seedCategories');
const http = require('http');
const { Server } = require('socket.io');
const { configureSocket } = require('./services/socketService');
const { initializeNotificationSocket } = require('./services/notificationService');

// Load env vars
dotenv.config({ path: path.join(__dirname, '.env') });

const PORT = process.env.PORT || 5000;

let server;
let subscriptionExpiryJob;

const startServer = async () => {
  await connectDB();
  await seedSubscriptionPlans();
  await seedCategories();

  server = http.createServer(app);
  const io = new Server(server, {
    cors: {
      origin: process.env.FRONTEND_URL || 'http://localhost:5173',
      credentials: true,
    },
  });
  configureSocket(io);
  initializeNotificationSocket(io);

  server.listen(PORT, () => {
    console.log(`Server running in ${process.env.NODE_ENV} mode on port ${PORT}`);
  });

  subscriptionExpiryJob = setInterval(() => {
    expireDueSubscriptions().catch((error) => {
      console.error('Subscription expiry job failed:', error.message);
    });
  }, 60 * 60 * 1000);

  if (subscriptionExpiryJob.unref) {
    subscriptionExpiryJob.unref();
  }
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err, promise) => {
  console.log(`Logged Error: ${err.message}`);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  console.log(`Error: ${err.message}`);
  if (server) {
    server.close(() => process.exit(1));
  } else {
    process.exit(1);
  }
});

startServer().catch((error) => {
  console.error('Server startup failed:', error.message);
  process.exit(1);
});
