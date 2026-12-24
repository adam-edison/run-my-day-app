import { cleanUp } from './clean-up';
import { printResult } from './harness';
import { readHarness } from './harness-settings';

await printResult(() => {
  const harness = readHarness();
  return cleanUp(harness, process.cwd());
});
