import 'server-only';
import dns from 'node:dns';
import mongoose from 'mongoose';

const cache = (globalThis.__mongoose ??= { promise: null });
const open = () => mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
export function connect() {
  if (!process.env.MONGODB_URI) throw new Error('MONGODB_URI is not set');
  cache.promise ??= open().catch((e) => {
    // On some Windows machines Node looks for a DNS server on 127.0.0.1, where there is none, so Atlas (mongodb+srv) addresses never resolve.
    if (e.code !== 'ECONNREFUSED' || e.syscall !== 'querySrv') throw e;
    dns.setServers(['1.1.1.1', '8.8.8.8']);
    return open();
  }).catch((e) => { cache.promise = null; throw e; });
  return cache.promise;
}
