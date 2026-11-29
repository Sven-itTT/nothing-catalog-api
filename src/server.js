import { createApp } from './app.js';
import { config } from './config/env.js';
import { prisma } from './config/prisma.js';

const app = createApp();
const server = app.listen(config.port, () => {
  console.log(`NOTHING.CATALOG API  ->  http://localhost:${config.port}/api`);
});

async function shutdown() {
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
