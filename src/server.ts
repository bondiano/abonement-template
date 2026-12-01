import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';

import { getBook, listBooks, searchBooks } from './books.ts';
import { openDb } from './db.ts';
import { extendLoan, loansOf } from './loans.ts';
import { cancelReservation, createReservation, reservationsOf } from './reservations.ts';
import { isEmpty, seed } from './seed.ts';
import { catalogPage, notFoundPage, readerPage } from './ui.ts';

const db = openDb(process.env['DB_PATH'] ?? 'abonement.db');
if (isEmpty(db)) seed(db);

const html = (res: ServerResponse, status: number, body: string): void => {
  res.writeHead(status, { 'content-type': 'text/html; charset=utf-8' });
  res.end(body);
};

const json = (res: ServerResponse, status: number, body: unknown): void => {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(body));
};

const redirect = (res: ServerResponse, to: string): void => {
  res.writeHead(303, { location: to });
  res.end();
};

const titles = (): Map<number, string> => {
  const rows = db.prepare('SELECT id, title FROM books').all() as { id: number; title: string }[];
  return new Map(rows.map((row) => [row.id, row.title]));
};

const route = (req: IncomingMessage, res: ServerResponse): void => {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname;
  console.log(`${req.method} ${path}`);

  if (req.method === 'GET' && path === '/') {
    const query = url.searchParams.get('q') ?? '';
    return html(res, 200, catalogPage(query === '' ? listBooks(db) : searchBooks(db, query), query));
  }

  const reader = /^\/readers\/(\d+)$/.exec(path);
  if (req.method === 'GET' && reader) {
    const id = Number(reader[1]);
    const row = db.prepare('SELECT name FROM readers WHERE id = ?').get(id) as { name: string } | undefined;
    if (row === undefined) return html(res, 404, notFoundPage());
    return html(res, 200, readerPage({ name: row.name, loans: loansOf(db, id), reservations: reservationsOf(db, id), titles: titles() }));
  }

  const reserve = /^\/books\/(\d+)\/reserve$/.exec(path);
  if (req.method === 'POST' && reserve) {
    const readerId = Number(url.searchParams.get('reader') ?? '1');
    const book = getBook(db, Number(reserve[1]));
    if (book === undefined) return html(res, 404, notFoundPage());
    try {
      createReservation(db, readerId, book.id);
    } catch (error) {
      console.log(`бронь не создана: ${(error as Error).message}`);
    }
    return redirect(res, `/readers/${readerId}`);
  }

  const cancel = /^\/reservations\/(\d+)\/cancel$/.exec(path);
  if (req.method === 'POST' && cancel) {
    cancelReservation(db, Number(cancel[1]));
    return redirect(res, req.headers.referer ?? '/');
  }

  const renew = /^\/loans\/(\d+)\/renew$/.exec(path);
  if (req.method === 'POST' && renew) {
    try {
      return json(res, 200, extendLoan(db, Number(renew[1])));
    } catch (error) {
      return json(res, 409, { error: (error as Error).message });
    }
  }

  return html(res, 404, notFoundPage());
};

const port = Number(process.env['PORT'] ?? 3000);
createServer(route).listen(port, () => {
  console.log(`Абонемент: http://localhost:${port}`);
});
