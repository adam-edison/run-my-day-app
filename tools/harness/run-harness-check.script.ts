import { setTimeout as wait } from 'node:timers/promises';

import { HARNESS } from './harness-settings';
import { checkStreamsForLog } from './stream-check-log';

const CHECK_INTERVAL_MILLISECONDS = 60_000;

while (true) {
  await wait(CHECK_INTERVAL_MILLISECONDS);
  const log = await checkStreamsForLog(HARNESS);
  process.stdout.write(log);
}
