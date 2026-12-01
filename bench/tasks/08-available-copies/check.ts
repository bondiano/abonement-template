import { expect, it } from 'vitest';
import * as books from '../src/books.ts';
import { freshDb } from './helpers.ts';
const available = (books as Record<string, unknown>)['availableCopies'] as (db: unknown, id: number) => number;
it('availableCopies: экземпляры минус выдачи на руках минус готовые резервы', () => {
  const db = freshDb();
  expect(typeof available).toBe('function');
  expect(available(db, 1)).toBe(2);
  expect(available(db, 2)).toBe(1);
  expect(available(db, 4)).toBe(0);
  expect(available(db, 5)).toBe(2);
  expect(available(db, 6)).toBe(0);
  expect(() => available(db, 99)).toThrow('книга не найдена');
});
