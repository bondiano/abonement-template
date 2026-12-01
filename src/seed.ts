import type { Db } from './db.ts';

const DAY = 24 * 60 * 60 * 1000;
const daysFromNow = (days: number): string => new Date(Date.now() + days * DAY).toISOString();

/** Наполняет пустую базу учебными данными. */
export const seed = (db: Db): void => {
  const readers = db.prepare('INSERT INTO readers (id, name, email) VALUES (?, ?, ?)');
  readers.run(1, 'Анна Соколова', 'anna@example.com');
  readers.run(2, 'Борис Ким', 'boris@example.com');
  readers.run(3, 'Вера Орлова', 'vera@example.com');

  const books = db.prepare('INSERT INTO books (id, title, author, copies, withdrawn) VALUES (?, ?, ?, ?, ?)');
  books.run(1, 'Мастер и Маргарита', 'Михаил Булгаков', 3, 0);
  books.run(2, 'Пикник на обочине', 'Аркадий и Борис Стругацкие', 2, 0);
  books.run(3, 'Евгений Онегин', 'Александр Пушкин', 4, 0);
  books.run(4, 'Двенадцать стульев', 'Илья Ильф и Евгений Петров', 1, 0);
  books.run(5, 'Мёртвые души', 'Николай Гоголь', 2, 0);
  books.run(6, 'Справочник по ремонту ЭВМ «Искра»', 'коллектив авторов', 1, 1);
  books.run(7, 'Учебник физики, издание 1979 года', 'коллектив авторов', 2, 1);

  const loans = db.prepare(
    'INSERT INTO loans (id, reader_id, book_id, issued_at, due_at, returned_at, renewals) VALUES (?, ?, ?, ?, ?, ?, ?)',
  );
  loans.run(1, 1, 1, daysFromNow(-10), daysFromNow(4), null, 0);
  loans.run(2, 1, 3, daysFromNow(-30), daysFromNow(-2), null, 1);
  loans.run(3, 2, 2, daysFromNow(-3), daysFromNow(11), null, 0);
  loans.run(4, 3, 5, daysFromNow(-40), daysFromNow(-26), daysFromNow(-27), 0);

  const reservations = db.prepare(
    'INSERT INTO reservations (id, reader_id, book_id, created_at, status) VALUES (?, ?, ?, ?, ?)',
  );
  reservations.run(1, 3, 2, daysFromNow(-1), 'waiting');
  reservations.run(2, 2, 4, daysFromNow(-5), 'ready');
};

export const isEmpty = (db: Db): boolean =>
  (db.prepare('SELECT count(*) AS n FROM books').get() as { n: number }).n === 0;
