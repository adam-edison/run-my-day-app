import { setTimeout as wait } from 'node:timers/promises';

import { readHarness } from './harness-settings';
import { checkStreamsForLog } from './stream-check-log';

const CHECK_INTERVAL_MILLISECONDS = 60_000;

const harness = readHarness();

while (true) {
  await wait(CHECK_INTERVAL_MILLISECONDS);
  const log = await checkStreamsForLog(harness);
  process.stdout.write(log);
}
