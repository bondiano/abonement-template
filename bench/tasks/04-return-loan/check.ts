import { expect, it } from 'vitest';
import * as loans from '../src/loans.ts';
import { freshDb } from './helpers.ts';
it('returnLoan закрывает выдачу один раз', () => {
  const db = freshDb();
  const back = (loans as Record<string, unknown>)['returnLoan'] as (db: unknown, id: number) => unknown;
  expect(typeof back).toBe('function');
  back(db, 1);
  expect(loans.getLoan(db, 1)?.returnedAt).not.toBeNull();
  expect(loans.loansOf(db, 1).map((loan) => loan.id)).not.toContain(1);
  expect(() => back(db, 1)).toThrow();
});
