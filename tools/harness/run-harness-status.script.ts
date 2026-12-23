import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { listStreams } from './stream-status';

await printResult(() => {
  const harness = readHarness();
  return listStreams(harness);
});
