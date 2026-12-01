import type { Book } from './books.ts';
import { fineFor, type Loan } from './loans.ts';
import type { Reservation } from './reservations.ts';

const escape = (text: string): string =>
  text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

const date = (iso: string): string => iso.slice(0, 10);

const layout = (title: string, body: string): string => `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · Абонемент</title>
<style>
  body { font: 16px/1.5 system-ui, sans-serif; max-width: 48rem; margin: 2rem auto; padding: 0 1rem; color: #222; }
  table { border-collapse: collapse; width: 100%; }
  td, th { border-bottom: 1px solid #ddd; padding: 0.4rem; text-align: left; }
  .late { color: #b00020; }
  nav a { margin-right: 1rem; }
</style>
</head>
<body>
<nav><a href="/">Каталог</a><a href="/readers/1">Анна</a><a href="/readers/2">Борис</a><a href="/readers/3">Вера</a></nav>
<h1>${escape(title)}</h1>
${body}
</body>
</html>`;

export const catalogPage = (books: readonly Book[], query: string): string =>
  layout(
    'Каталог',
    `<form method="get" action="/">
  <input name="q" value="${escape(query)}" placeholder="Название или автор">
  <button>Найти</button>
</form>
<table>
  <tr><th>Книга</th><th>Автор</th><th>Экземпляров</th><th></th></tr>
  ${books
    .map(
      (book) => `<tr>
    <td>${escape(book.title)}</td>
    <td>${escape(book.author)}</td>
    <td>${book.copies}</td>
    <td><form method="post" action="/books/${book.id}/reserve?reader=1"><button>Забронировать</button></form></td>
  </tr>`,
    )
    .join('\n  ')}
</table>`,
  );

type ReaderView = {
  readonly name: string;
  readonly loans: readonly Loan[];
  readonly reservations: readonly Reservation[];
  readonly titles: ReadonlyMap<number, string>;
};

export const readerPage = (view: ReaderView): string =>
  layout(
    view.name,
    `<h2>На руках</h2>
<table>
  <tr><th>Книга</th><th>Вернуть до</th><th>Штраф</th><th></th></tr>
  ${view.loans
    .map((loan) => {
      const fine = fineFor(loan);
      return `<tr>
    <td>${escape(view.titles.get(loan.bookId) ?? '?')}</td>
    <td data-due="${loan.id}">${date(loan.dueAt)}</td>
    <td class="${fine > 0 ? 'late' : ''}">${fine > 0 ? `${fine} ₽` : 'нет'}</td>
    <td><button data-renew="${loan.id}">Продлить</button></td>
  </tr>`;
    })
    .join('\n  ')}
</table>
<p id="renew-status" role="status"></p>
<h2>Брони</h2>
<ul>
  ${view.reservations
    .map(
      (reservation) => `<li>${escape(view.titles.get(reservation.bookId) ?? '?')}: ${reservation.status === 'ready' ? 'ждёт на стойке' : 'в очереди'}
    <form method="post" action="/reservations/${reservation.id}/cancel" style="display:inline"><button>Отменить бронь</button></form></li>`,
    )
    .join('\n  ')}
</ul>
<script>
  for (const button of document.querySelectorAll('[data-renew]')) {
    button.addEventListener('click', async () => {
      const id = button.dataset.loanId;
      const response = await fetch('/loans/' + id + '/renew', { method: 'POST' });
      if (!response.ok) return;
      const { dueAt } = await response.json();
      document.querySelector('[data-due="' + id + '"]').textContent = dueAt.slice(0, 10);
      document.getElementById('renew-status').textContent = 'Продлено';
    });
  }
</script>`,
  );

export const notFoundPage = (): string => layout('Не найдено', '<p>Такой страницы нет.</p>');
