import { setTimeout as wait } from 'node:timers/promises';

import { hasNewAnswer } from './hand-tests/stream-answers';
import type { Harness } from './harness.domain';
import { withProgressStore } from './progress-store';

interface CheckTimes {
  lastCheckAt: Date;
  longestWaitMilliseconds: number;
  pauseMilliseconds: number;
}

export async function waitForNextCheck(
  harness: Harness,
  { lastCheckAt, longestWaitMilliseconds, pauseMilliseconds }: CheckTimes
): Promise<void> {
  const endsAt = Date.now() + longestWaitMilliseconds;
  const since = lastCheckAt.toISOString();

  while (Date.now() < endsAt) {
    await wait(pauseMilliseconds);

    if (isAnswerSaved(harness, since)) {
      return;
    }
  }
}

function isAnswerSaved({ databasePath }: Harness, since: string): boolean {
  try {
    return withProgressStore(databasePath, database => hasNewAnswer(database, since));
  } catch (error) {
    const time = new Date().toISOString();
    process.stdout.write(`${time} The new answers could not be read. ${String(error)}\n`);
    return false;
  }
}
