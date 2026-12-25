// Local MongoDB for development when you have no Atlas cluster. Data persists in ~/.img-calorie-db
// (outside the project on purpose: cloud-synced folders such as OneDrive can corrupt database files).
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { MongoMemoryServer } from 'mongodb-memory-server';

const dbPath = join(homedir(), '.img-calorie-db');
mkdirSync(dbPath, { recursive: true });
const db = await MongoMemoryServer.create({ instance: { port: Number(process.env.DEV_DB_PORT) || 27018, dbPath, storageEngine: 'wiredTiger' } });
console.log(`MongoDB ready: ${db.getUri('img-calorie')}`);
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, async () => { await db.stop({ doCleanup: false }); process.exit(0); });
