import { env } from './config/env.ts';
import { closeDatabase } from './db/connection.ts';
import { createApp } from './app.ts';

const app = createApp();

const server = app.listen(env.PORT, () => {
  console.log(`MOSA backend listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

function shutdown(signal: string): void {
  console.log(`Received ${signal}, shutting down MOSA backend...`);
  server.close(() => {
    closeDatabase();
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
