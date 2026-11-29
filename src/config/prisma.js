import { PrismaClient } from '@prisma/client';
import { config } from './env.js';

// Never enable the "query" log level: query arguments may contain sensitive data.
export const prisma = new PrismaClient({
  log: config.nodeEnv === 'development' ? ['error', 'warn'] : ['error'],
});
