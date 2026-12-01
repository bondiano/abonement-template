import { describe, expect, it } from 'vitest';

import { cancelReservation, createReservation, reservationsOf } from '../src/reservations.ts';
import { freshDb } from './helpers.ts';

describe('брони', () => {
  it('читатель бронирует книгу и видит её в списке', () => {
    const db = freshDb();
    const reservation = createReservation(db, 1, 5);
    expect(reservationsOf(db, 1).map((row) => row.id)).toContain(reservation.id);
  });

  it('вторая бронь той же книги отклоняется', () => {
    const db = freshDb();
    createReservation(db, 1, 5);
    expect(() => createReservation(db, 1, 5)).toThrow('уже забронирована');
  });

  it('отменённая бронь пропадает из списка', () => {
    const db = freshDb();
    const reservation = createReservation(db, 1, 5);
    cancelReservation(db, reservation.id);
    expect(reservationsOf(db, 1).map((row) => row.id)).not.toContain(reservation.id);
  });
});
