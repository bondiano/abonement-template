import { expect, it } from 'vitest';
import { readerPage } from '../src/ui.ts';
it('кнопка «Продлить» шлёт номер выдачи', () => {
  const html = readerPage({ name: 'Анна', loans: [{ id: 7, readerId: 1, bookId: 1, issuedAt: '2026-01-01T00:00:00.000Z', dueAt: '2999-01-01T00:00:00.000Z', returnedAt: null, renewals: 0 }], reservations: [], titles: new Map([[1, 'Книга']]) });
  const readsRenew = html.includes('dataset.renew') || html.includes("getAttribute('data-renew')") || html.includes('getAttribute("data-renew")');
  const hasLoanId = /data-loan-id="7"/.test(html) && html.includes('dataset.loanId');
  expect(readsRenew || hasLoanId).toBe(true);
});
