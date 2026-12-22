import { connectDB, disconnectDB } from '../config/db.js';
import { runSeed } from './seedData.js';

async function main() {
  const force = process.argv.includes('--force');
  await connectDB();
  await runSeed({ force, silent: false });
  await disconnectDB();
}

main().catch((err) => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
