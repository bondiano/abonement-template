import { describe, expect, it } from 'vitest';

import { extendLoan, getLoan, LOAN_DAYS } from '../src/loans.ts';
import { freshDb } from './helpers.ts';

const DAY = 24 * 60 * 60 * 1000;

describe('продление', () => {
  it('сдвигает срок на LOAN_DAYS дней', () => {
    const db = freshDb();
    const before = getLoan(db, 1);
    const after = extendLoan(db, 1);
    expect(before).toBeDefined();
    expect(new Date(after.dueAt).getTime() - new Date(before!.dueAt).getTime()).toBe(LOAN_DAYS * DAY);
    expect(after.renewals).toBe(1);
  });

  it('нельзя продлить, если на книгу есть бронь', () => {
    const db = freshDb();
    db.prepare("INSERT INTO reservations (reader_id, book_id, created_at, status) VALUES (3, 1, '2026-01-01', 'waiting')").run();
    expect(() => extendLoan(db, 1)).toThrow('бронь');
  });
});
