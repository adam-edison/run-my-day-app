import { setTimeout as wait } from 'node:timers/promises';

import { readHarness } from './harness-settings';
import { checkStreamsForLog } from './stream-check-log';

const CHECK_INTERVAL_MILLISECONDS = 60_000;
const NO_WAIT_SECONDS = 0;

const harness = readHarness(NO_WAIT_SECONDS);

while (true) {
  await wait(CHECK_INTERVAL_MILLISECONDS);
  const log = await checkStreamsForLog(harness);
  process.stdout.write(log);
}
