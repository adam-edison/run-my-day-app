import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { prepareHandTest } from './prepare-hand-test';

await printResult(() => {
  const harness = readHarness();
  return prepareHandTest(harness, process.cwd());
});
