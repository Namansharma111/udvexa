// Development database: a real MongoDB with data kept in <home>/.udvexa, so nothing has to be installed.
// Kept out of the project folder because cloud sync tools such as OneDrive can corrupt live database files.
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { createConnection } from 'node:net';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

const port = 27018;
const inUse = await new Promise((done) => {
  const s = createConnection(port, '127.0.0.1').once('connect', () => { s.end(); done(true); }).once('error', () => done(false));
});
if (inUse) {
  console.log(`A database is already running on port ${port}.`);
  setInterval(() => {}, 1 << 30);
} else {
  const base = join(homedir(), '.udvexa');
  const dbPath = join(base, 'data');
  mkdirSync(dbPath, { recursive: true });
  console.log('Starting MongoDB (the first start downloads it, which can take a few minutes)...');
  const server = await MongoMemoryServer.create({
    binary: { downloadDir: join(base, 'bin'), version: '8.0.4' },
    instance: { port, ip: '127.0.0.1', dbPath, storageEngine: 'wiredTiger', launchTimeout: 60_000 },
  });
  console.log(`MongoDB is ready on port ${port}. Data folder: ${dbPath}`);
  const stop = async () => { await server.stop({ doCleanup: false }); process.exit(0); };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
}