import { setTimeout as wait } from 'node:timers/promises';

import { readHarness } from './harness-settings';
import { keepMacAwake } from './keep-mac-awake';
import { checkStreamsForLog, writeLogLines } from './stream-check-log';

const CHECK_INTERVAL_MILLISECONDS = 60_000;
const NO_WAIT_SECONDS = 0;

const harness = readHarness(NO_WAIT_SECONDS);

void keepMacAwake(harness, process.pid).then(problems => {
  process.stdout.write(writeLogLines(problems));
});

while (true) {
  await wait(CHECK_INTERVAL_MILLISECONDS);
  const log = await checkStreamsForLog(harness);
  process.stdout.write(log);
}
