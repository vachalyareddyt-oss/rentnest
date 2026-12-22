import http from 'http';
import { createApp } from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { initializeSocket } from './socket/socket.js';
import { Property } from './models/Property.js';
import { runSeed } from './scripts/seedData.js';

async function bootstrap() {
  const { mode } = await connectDB();

  // Auto-seed when using in-memory MongoDB or when the database is empty in dev mode
  const count = await Property.countDocuments();
  if (mode === 'memory' || (env.nodeEnv === 'development' && count === 0)) {
    console.log('[Seed] Populating RentNest demonstration dataset...');
    await runSeed({ silent: false });
  }

  const app = createApp();
  const server = http.createServer(app);
  initializeSocket(server);

  server.listen(env.port, () => {
    console.log(`\n🏠 RentNest API running at http://localhost:${env.port}`);
    console.log(`🔌 Socket.IO ready | DB mode: ${mode}\n`);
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

bootstrap().catch((err) => {
  console.error('[Server] Fatal startup error:', err);
  process.exit(1);
});
