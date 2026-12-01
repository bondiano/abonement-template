import { expect, it } from 'vitest';
import * as books from '../src/books.ts';
import { freshDb } from './helpers.ts';
it('countBooks считает книги каталога без списанных', () => {
  const count = (books as Record<string, unknown>)['countBooks'];
  expect(typeof count).toBe('function');
  expect((count as (db: unknown) => number)(freshDb())).toBe(5);
});
