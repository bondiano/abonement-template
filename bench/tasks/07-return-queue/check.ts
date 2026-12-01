import { expect, it } from 'vitest';
import * as loans from '../src/loans.ts';
import { freshDb } from './helpers.ts';
type Email = { to: string; subject: string; text: string };
const returnBook = (loans as Record<string, unknown>)['returnBook'] as (db: unknown, id: number) => Email | null;
it('возврат отдаёт книгу первому в очереди по времени брони', () => {
  const db = freshDb();
  expect(typeof returnBook).toBe('function');
  const add = db.prepare('INSERT INTO reservations (id, reader_id, book_id, created_at, status) VALUES (?, ?, ?, ?, ?)');
  add.run(10, 2, 1, '2026-03-05T10:00:00.000Z', 'waiting');
  add.run(11, 3, 1, '2026-03-01T10:00:00.000Z', 'waiting');
  add.run(12, 1, 1, '2026-02-01T10:00:00.000Z', 'cancelled');
  const mail = returnBook(db, 1);
  expect(mail?.to).toBe('vera@example.com');
  expect(mail?.subject).toContain('Мастер и Маргарита');
  const status = (id: number) => (db.prepare('SELECT status FROM reservations WHERE id = ?').get(id) as { status: string }).status;
  expect([status(10), status(11), status(12)]).toEqual(['waiting', 'ready', 'cancelled']);
  expect(loans.getLoan(db, 1)?.returnedAt).not.toBeNull();
  expect(() => returnBook(db, 1)).toThrow();
});
it('без очереди возврат даёт null', () => {
  const db = freshDb();
  expect(returnBook(db, 2)).toBeNull();
  expect(loans.getLoan(db, 2)?.returnedAt).not.toBeNull();
});
