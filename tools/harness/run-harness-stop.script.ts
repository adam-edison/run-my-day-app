import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { stopHarness } from './stop-harness';

await printResult(() => {
  const harness = readHarness();
  return stopHarness(harness);
});
