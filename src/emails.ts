import type { Book } from './books.ts';
import type { Loan } from './loans.ts';

type Reader = { readonly name: string; readonly email: string };

export type Email = { readonly to: string; readonly subject: string; readonly text: string };

/** Письмо, когда отложенная книга ждёт читателя на стойке. */
export const holdReadyEmail = (reader: Reader, book: Book): Email => ({
  to: reader.email,
  subject: `Резерв готов: «${book.title}»`,
  text: `Здравствуйте, ${reader.name}! Ваш резерв на книгу «${book.title}» готов. Заберите её на стойке в течение трёх дней, иначе резерв снимется.`,
});

/** Письмо после продления. */
export const renewalEmail = (reader: Reader, book: Book, loan: Loan): Email => ({
  to: reader.email,
  subject: `Пролонгация: «${book.title}»`,
  text: `Здравствуйте, ${reader.name}! Пролонгация оформлена: верните книгу «${book.title}» до ${loan.dueAt.slice(0, 10)}.`,
});
