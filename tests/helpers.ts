import { openDb, type Db } from '../src/db.ts';
import { seed } from '../src/seed.ts';

export const freshDb = (): Db => {
  const db = openDb(':memory:');
  seed(db);
  return db;
};
