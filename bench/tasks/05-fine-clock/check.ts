import { expect, it } from 'vitest';
import { fineFor, type Loan } from '../src/loans.ts';
it('штраф считается от переданного now', () => {
  const loan: Loan = { id: 1, readerId: 1, bookId: 1, issuedAt: '2026-01-01T00:00:00.000Z', dueAt: '2026-01-10T00:00:00.000Z', returnedAt: null, renewals: 0 };
  const fine = fineFor as (loan: Loan, now?: Date) => number;
  expect(fine(loan, new Date('2026-01-13T12:00:00.000Z'))).toBe(30);
  expect(fine(loan, new Date('2026-01-09T00:00:00.000Z'))).toBe(0);
});
