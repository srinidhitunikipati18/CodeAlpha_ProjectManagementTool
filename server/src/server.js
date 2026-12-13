const config = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { seedDemoData } = require('./config/seed');
const { createApp } = require('./app');

async function startServer() {
  const dbInfo = await connectDB();
  console.log(`[DB] Connected in "${dbInfo.mode}" mode`);

  // Automatically seed sample workspace data if database is empty in dev
  if (!config.isTest) {
    const seedResult = await seedDemoData();
    if (seedResult.seeded) {
      console.log(
        `[Seed] Demo workspace initialized (${seedResult.users} users, ${seedResult.projects} projects, ${seedResult.tasks} tasks)`
      );
    }
  }

  const app = createApp();
  const server = app.listen(config.port, () => {
    console.log(`TaskFlow API running at http://localhost:${config.port}`);
  });

  const shutdown = async () => {
    console.log('\n[Server] Shutting down gracefully...');
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

if (require.main === module) {
  startServer().catch((err) => {
    console.error('[Startup Error]', err);
    process.exit(1);
  });
}

module.exports = { startServer };
