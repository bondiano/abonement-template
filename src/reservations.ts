import type { Db } from './db.ts';

export type ReservationStatus = 'waiting' | 'ready' | 'picked' | 'cancelled';

export type Reservation = {
  readonly id: number;
  readonly readerId: number;
  readonly bookId: number;
  readonly createdAt: string;
  readonly status: ReservationStatus;
};

const COLUMNS = 'id, reader_id AS readerId, book_id AS bookId, created_at AS createdAt, status';

export const reservationsOf = (db: Db, readerId: number): Reservation[] =>
  db
    .prepare(`SELECT ${COLUMNS} FROM reservations WHERE reader_id = ? AND status IN ('waiting', 'ready') ORDER BY created_at`)
    .all(readerId) as Reservation[];

export const createReservation = (db: Db, readerId: number, bookId: number): Reservation => {
  const existing = db
    .prepare("SELECT id FROM reservations WHERE reader_id = ? AND book_id = ? AND status IN ('waiting', 'ready')")
    .get(readerId, bookId);
  if (existing !== undefined) throw new Error('эта книга уже забронирована вами');
  const result = db
    .prepare("INSERT INTO reservations (reader_id, book_id, created_at, status) VALUES (?, ?, ?, 'waiting')")
    .run(readerId, bookId, new Date().toISOString());
  return { id: Number(result.lastInsertRowid), readerId, bookId, createdAt: new Date().toISOString(), status: 'waiting' };
};

export const cancelReservation = (db: Db, id: number): void => {
  db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ? AND status IN ('waiting', 'ready')").run(id);
};
