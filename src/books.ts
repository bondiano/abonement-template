import type { Db } from './db.ts';

export type Book = {
  readonly id: number;
  readonly title: string;
  readonly author: string;
  readonly copies: number;
};

const COLUMNS = 'id, title, author, copies';

/** Каталог: все книги, кроме списанных. */
export const listBooks = (db: Db): Book[] =>
  db.prepare(`SELECT ${COLUMNS} FROM books WHERE withdrawn = 0 ORDER BY title`).all() as Book[];

export const getBook = (db: Db, id: number): Book | undefined =>
  db.prepare(`SELECT ${COLUMNS} FROM books WHERE id = ?`).get(id) as Book | undefined;

/** Поиск по названию и автору. Списанные книги в выдачу не попадают. */
export const searchBooks = (db: Db, query: string): Book[] =>
  db
    .prepare(
      `SELECT ${COLUMNS} FROM books WHERE withdrawn = 0 AND (title LIKE '%${query}%' OR author LIKE '%${query}%') ORDER BY title`,
    )
    .all() as Book[];
