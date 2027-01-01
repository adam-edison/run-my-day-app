import { runGit } from '../git-folder';
import type { Harness } from '../harness.domain';
import { ProgramError } from '../harness.error';
import { withProgressStore } from '../progress-store';
import type { TestWork } from './app-updates';
import { isPassedBefore, type ListedHandTest } from './hand-test.domain';
import { changeApp, tellStream } from './hand-test-changes';
import { writeConflictMessage } from './hand-test-message.domain';
import { listStreamMessages } from './stream-messages';

const CONFLICT_EXIT_CODE = 1;

export async function reportConflict(
  harness: Harness,
  { held, folder, mayChange }: TestWork,
  { app, cases }: ListedHandTest
): Promise<void> {
  const { ticketNumber } = held;
  const messages = withProgressStore(harness.databasePath, database =>
    listStreamMessages(database, ticketNumber)
  );
  const isReadyToMerge = app.isMainMerged || cases.every(({ entry }) => isPassedBefore(entry));

  if (!mayChange || !isReadyToMerge || messages.length > 0) {
    return;
  }

  await runGit(harness, folder, ['fetch', '--quiet', 'origin']);
  const newestMain = await runGit(harness, folder, ['rev-parse', 'origin/main']);

  if (app.refusedMain !== newestMain && !(await isMainMergeable(harness, folder))) {
    changeApp(harness, ticketNumber, { refusedMain: newestMain });
    tellStream(harness, ticketNumber, writeConflictMessage(ticketNumber));
  }
}

async function isMainMergeable(harness: Harness, folder: string): Promise<boolean> {
  try {
    await runGit(harness, folder, ['merge-tree', '--write-tree', 'HEAD', 'origin/main']);
    return true;
  } catch (error) {
    if (error instanceof ProgramError && error.exitCode === CONFLICT_EXIT_CODE) {
      return false;
    }

    throw error;
  }
}
