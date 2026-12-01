import { expect, it } from 'vitest';
import { extendLoan } from '../src/loans.ts';
import { freshDb } from './helpers.ts';
it('третье продление отклоняется', () => {
  const db = freshDb();
  extendLoan(db, 1);
  extendLoan(db, 1);
  expect(() => extendLoan(db, 1)).toThrow('продлевать больше нельзя');
});
