import type { Db } from './db.ts';

export const LOAN_DAYS = 14;
export const MAX_RENEWALS = 2;
/** Рублей за каждый день просрочки. */
export const FINE_PER_DAY = 10;

const DAY = 24 * 60 * 60 * 1000;

export type Loan = {
  readonly id: number;
  readonly readerId: number;
  readonly bookId: number;
  readonly issuedAt: string;
  readonly dueAt: string;
  readonly returnedAt: string | null;
  readonly renewals: number;
};

const COLUMNS =
  'id, reader_id AS readerId, book_id AS bookId, issued_at AS issuedAt, due_at AS dueAt, returned_at AS returnedAt, renewals';

export const getLoan = (db: Db, id: number): Loan | undefined =>
  db.prepare(`SELECT ${COLUMNS} FROM loans WHERE id = ?`).get(id) as Loan | undefined;

/** Книги на руках у читателя. */
export const loansOf = (db: Db, readerId: number): Loan[] =>
  db
    .prepare(`SELECT ${COLUMNS} FROM loans WHERE reader_id = ? AND returned_at IS NULL ORDER BY due_at`)
    .all(readerId) as Loan[];

/** Штраф за просрочку в рублях. */
export const fineFor = (loan: Loan): number => {
  const end = loan.returnedAt === null ? new Date() : new Date(loan.returnedAt);
  const late = Math.floor((end.getTime() - new Date(loan.dueAt).getTime()) / DAY);
  return late > 0 ? late * FINE_PER_DAY : 0;
};

/** Продлевает выдачу ещё на LOAN_DAYS дней. */
export const extendLoan = (db: Db, loanId: number): Loan => {
  const loan = getLoan(db, loanId);
  if (loan === undefined || loan.returnedAt !== null) throw new Error('выдача не найдена или уже закрыта');
  if (loan.renewals > MAX_RENEWALS) throw new Error('продлевать больше нельзя');
  if (fineFor(loan) > 0) throw new Error('сначала оплатите пени');
  const waiting = db
    .prepare("SELECT count(*) AS n FROM reservations WHERE book_id = ? AND status = 'waiting'")
    .get(loan.bookId) as { n: number };
  if (waiting.n > 0) throw new Error('на книгу есть бронь');
  const due = new Date(new Date(loan.dueAt).getTime() + LOAN_DAYS * DAY).toISOString();
  db.prepare('UPDATE loans SET due_at = ?, renewals = renewals + 1 WHERE id = ?').run(due, loanId);
  const renewed = getLoan(db, loanId);
  if (renewed === undefined) throw new Error('выдача пропала после продления');
  return renewed;
};
