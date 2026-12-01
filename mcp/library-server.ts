// MCP-сервер «Абонемента» для урока 47: два инструмента над учебной базой.
// Транспорт stdio: по сообщению JSON-RPC на строку; журнал только в stderr.
// Запуск: node mcp/library-server.ts
import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline';

import { openDb } from '../src/db.ts';
import { seed } from '../src/seed.ts';

type Review = { readonly bookId: number; readonly author: string; readonly text: string };
type Request = { jsonrpc: '2.0'; id?: number | string; method: string; params?: Record<string, unknown> };

const VERSIONS = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const reviews = JSON.parse(readFileSync(new URL('reviews.json', import.meta.url), 'utf8')) as Review[];
const db = openDb(':memory:');
seed(db);

const TOOLS = [
  {
    name: 'find_books',
    description: 'Найти книги в каталоге библиотеки по названию или автору. Списанные книги не показываются.',
    inputSchema: {
      type: 'object',
      properties: { query: { type: 'string', description: 'Часть названия или фамилии автора' } },
      required: ['query'],
    },
  },
  {
    name: 'book_reviews',
    description: 'Отзывы читателей о книге по её номеру из find_books.',
    inputSchema: {
      type: 'object',
      properties: { bookId: { type: 'integer', description: 'Номер книги' } },
      required: ['bookId'],
    },
  },
];

const text = (value: string, isError = false) => ({ content: [{ type: 'text', text: value }], isError });

const findBooks = (query: string) => {
  // Регистр сравниваем в JS: lower() в SQLite не знает кириллицу.
  const needle = query.toLocaleLowerCase('ru');
  const rows = (
    db
      .prepare(
        `SELECT b.id, b.title, b.author, b.copies,
          (SELECT count(*) FROM loans l WHERE l.book_id = b.id AND l.returned_at IS NULL) AS onLoan
         FROM books b WHERE b.withdrawn = 0 ORDER BY b.title`,
      )
      .all() as { id: number; title: string; author: string; copies: number; onLoan: number }[]
  ).filter((b) => `${b.title} ${b.author}`.toLocaleLowerCase('ru').includes(needle));
  if (rows.length === 0) return text(`По запросу «${query}» книг нет.`);
  return text(rows.map((b) => `${b.id}. «${b.title}», ${b.author}. Экземпляров: ${b.copies}, на руках: ${b.onLoan}.`).join('\n'));
};

const bookReviews = (bookId: number) => {
  const own = reviews.filter((review) => review.bookId === bookId);
  if (own.length === 0) return text(`Отзывов о книге ${bookId} нет.`);
  return text(own.map((review) => `${review.author}: ${review.text}`).join('\n\n'));
};

const callTool = (name: unknown, args: Record<string, unknown>) => {
  if (name === 'find_books') {
    return typeof args.query === 'string' ? findBooks(args.query) : text('Нужен параметр query: строка.', true);
  }
  if (name === 'book_reviews') {
    return Number.isInteger(args.bookId) ? bookReviews(args.bookId as number) : text('Нужен параметр bookId: целое число.', true);
  }
  return null;
};

/** Ответ на одно сообщение; null для уведомлений, на них не отвечают. */
const handle = (message: Request): object | null => {
  if (message.id === undefined) return null;
  const reply = (result: object) => ({ jsonrpc: '2.0', id: message.id, result });
  const fail = (code: number, text: string) => ({ jsonrpc: '2.0', id: message.id, error: { code, message: text } });
  switch (message.method) {
    case 'initialize': {
      const asked = message.params?.protocolVersion;
      return reply({
        protocolVersion: typeof asked === 'string' && VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'abonement-library', version: '1.0.0' },
      });
    }
    case 'ping':
      return reply({});
    case 'tools/list':
      return reply({ tools: TOOLS });
    case 'tools/call': {
      const result = callTool(message.params?.name, (message.params?.arguments ?? {}) as Record<string, unknown>);
      return result === null ? fail(-32602, `Нет такого инструмента: ${String(message.params?.name)}`) : reply(result);
    }
    default:
      return fail(-32601, `Метод не поддерживается: ${message.method}`);
  }
};

const lines = createInterface({ input: process.stdin });
lines.on('line', (line) => {
  if (line.trim() === '') return;
  let message: Request;
  try {
    message = JSON.parse(line) as Request;
  } catch {
    process.stdout.write(`${JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Строка не JSON' } })}\n`);
    return;
  }
  const answer = handle(message);
  if (answer !== null) process.stdout.write(`${JSON.stringify(answer)}\n`);
});
process.stderr.write('abonement-library: готов, жду сообщений в stdin\n');
