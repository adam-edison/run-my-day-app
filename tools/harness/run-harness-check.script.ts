import { readHarness } from './harness-settings';
import { waitForNextCheck } from './next-check';
import { checkStreamsForLog } from './stream-check-log';

const CHECK_INTERVAL_MILLISECONDS = 60_000;
const ANSWER_PAUSE_MILLISECONDS = 1000;
const NO_WAIT_SECONDS = 0;

const harness = readHarness(NO_WAIT_SECONDS);
let lastCheckAt = new Date();

while (true) {
  await waitForNextCheck(harness, {
    lastCheckAt,
    longestWaitMilliseconds: CHECK_INTERVAL_MILLISECONDS,
    pauseMilliseconds: ANSWER_PAUSE_MILLISECONDS,
  });
  lastCheckAt = new Date();
  const log = await checkStreamsForLog(harness);
  process.stdout.write(log);
}
