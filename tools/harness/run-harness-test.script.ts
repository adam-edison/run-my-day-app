import { exitWithResult } from './harness';
import { readHarness } from './harness-settings';
import { runStreamTests } from './test-run';

const [, , ...testArgs] = process.argv;

await exitWithResult(() => {
  const harness = readHarness();
  return runStreamTests(harness, { folder: process.cwd(), testArgs });
});
