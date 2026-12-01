import { describe, expect, it } from 'vitest';

import { listBooks, searchBooks } from '../src/books.ts';
import { freshDb } from './helpers.ts';

describe('каталог', () => {
  it('списанные книги не видны', () => {
    const titles = listBooks(freshDb()).map((book) => book.title);
    expect(titles).toContain('Мастер и Маргарита');
    expect(titles).not.toContain('Учебник физики, издание 1979 года');
  });

  it('ищет по названию и автору', () => {
    const db = freshDb();
    expect(searchBooks(db, 'Пикник').map((book) => book.id)).toEqual([2]);
    expect(searchBooks(db, 'Гоголь').map((book) => book.id)).toEqual([5]);
  });
});
