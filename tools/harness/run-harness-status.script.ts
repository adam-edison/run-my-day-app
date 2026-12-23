import { listStreams, printResult } from './harness';
import { readHarness } from './harness-settings';

await printResult(() => {
  const harness = readHarness();
  return listStreams(harness);
});
