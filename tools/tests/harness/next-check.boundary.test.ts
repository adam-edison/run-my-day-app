import { dirname } from 'node:path';

import { describe, expect, it } from 'vitest';

import { waitForNextCheck } from '../../harness/next-check';
import { sendAnswer, startWithQuestion, writeByStream } from '../_fixtures/harness/transcripts';

describe('the wait for the next check of the streams', () => {
  it('ends early for a new answer, but not for one that the last check saw', async () => {
    const { harness, address } = await startWithQuestion([writeByStream('first', 'Which one?')]);
    const beforeText = new Date();
    const times = { longestWaitMilliseconds: 400, pauseMilliseconds: 20 };
    await new Promise(resolve => setTimeout(resolve, 5));
    await sendAnswer(address, 'first', 'Folders.');

    const startedAt = Date.now();
    await waitForNextCheck(harness, { ...times, lastCheckAt: beforeText });
    const waitForNewText = Date.now() - startedAt;
    await waitForNextCheck(harness, { ...times, lastCheckAt: new Date() });
    const waitForSeenText = Date.now() - startedAt - waitForNewText;

    expect(waitForNewText).toBeLessThan(400);
    expect(waitForSeenText).toBeGreaterThanOrEqual(400);
  });

  it('goes on when the saved answers cannot be read', async () => {
    const { harness } = await startWithQuestion([]);
    const unreadable = { ...harness, databasePath: dirname(harness.databasePath) };
    const startedAt = Date.now();

    await waitForNextCheck(unreadable, {
      lastCheckAt: new Date(),
      longestWaitMilliseconds: 100,
      pauseMilliseconds: 20,
    });

    expect(Date.now() - startedAt).toBeGreaterThanOrEqual(100);
  });
});
