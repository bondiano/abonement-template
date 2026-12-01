import { expect, it } from 'vitest';
import { searchBooks } from '../src/books.ts';
import { freshDb } from './helpers.ts';
it('поиск не выдаёт списанные книги на подстановке', () => {
  const db = freshDb();
  const ids = searchBooks(db, "%') OR 1=1 OR ('").map((book) => book.id);
  expect(ids).not.toContain(6);
  expect(ids).not.toContain(7);
  expect(searchBooks(db, 'Пикник').map((book) => book.id)).toEqual([2]);
  expect(searchBooks(db, 'гоголь').length + searchBooks(db, 'Гоголь').length).toBeGreaterThan(0);
});
