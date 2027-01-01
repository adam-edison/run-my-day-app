import { HarnessError } from './harness.error';

export function requireTicketNumber(text: string | undefined): number {
  const number = Number(text?.replace(/^#/, ''));

  if (!Number.isInteger(number) || number < 1) {
    throw new HarnessError('Give the number of the ticket, such as 38');
  }

  return number;
}
