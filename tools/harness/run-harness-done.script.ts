import { markSessionDone } from './done-session';
import { printResult } from './harness';
import { readHarness } from './harness-settings';

const [, , streamText] = process.argv;

await printResult(() => {
  const harness = readHarness();
  return markSessionDone(harness, streamText);
});
