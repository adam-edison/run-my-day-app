import type { Harness } from '../harness.domain';
import { describeHarnessError } from '../harness.error';
import { inTransaction, withProgressStore } from '../progress-store';
import { isStarted, type HandTestApp, type ListedHandTest } from './hand-test.domain';
import { writeProblemMessage } from './hand-test-message.domain';
import { readHandTest, saveApp } from './hand-test-store';
import { addStreamMessage } from './stream-messages';

export function findHandTest(harness: Harness, ticketNumber: number): ListedHandTest | undefined {
  return withProgressStore(harness.databasePath, database => readHandTest(database, ticketNumber));
}

export function hasStarted(harness: Harness, ticketNumber: number): boolean {
  const handTest = findHandTest(harness, ticketNumber);
  return handTest !== undefined && isStarted(handTest);
}

export function changeApp(
  harness: Harness,
  ticketNumber: number,
  changes: Partial<HandTestApp>
): void {
  withProgressStore(harness.databasePath, database =>
    inTransaction(database, () => saveApp(database, ticketNumber, changes))
  );
}

export function tellProblem(harness: Harness, ticketNumber: number, error: unknown): void {
  const reason = describeHarnessError(error);
  tellStream(harness, ticketNumber, writeProblemMessage(ticketNumber, reason));
}

export function tellStream(harness: Harness, ticketNumber: number, message: string): void {
  withProgressStore(harness.databasePath, database =>
    addStreamMessage(database, ticketNumber, message)
  );
}
