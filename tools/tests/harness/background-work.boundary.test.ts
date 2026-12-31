import { describe, expect, it } from 'vitest';

import { checkStreams } from '../../harness/stream-check';
import { minutesFromNow, readLastMessage } from '../_fixtures/harness/github';
import { submitDuringBackgroundWork } from '../_fixtures/harness/hand-tests';
import { listClaudeCalls } from '../_fixtures/harness/harness';

const SESSION = '#38 Scan folders';

describe('results for a stream whose program still runs in the background', () => {
  it('wait while the last message of the stream is 9 minutes old', async () => {
    const harness = await submitDuringBackgroundWork(SESSION, minutesFromNow(-9));

    const lines = await checkStreams(harness);

    expect(lines).toEqual([]);
    expect(await listClaudeCalls(harness, 'stop')).toEqual([]);
  });

  it('stop the program and reach the stream when its last message is 11 minutes old', async () => {
    const harness = await submitDuringBackgroundWork(SESSION, minutesFromNow(-11));

    const lines = await checkStreams(harness);

    const message = await readLastMessage(harness);
    expect(lines).toEqual(['Stream 1: woken with a hand test message']);
    expect(await listClaudeCalls(harness, 'stop')).toHaveLength(1);
    expect(message).toContain('1. Scan a folder: failed');
    expect(message).toMatch(
      /\n\nThis message stopped your programs that still ran in the background/
    );
  });
});
