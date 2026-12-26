import { runBranchTests } from './branch-tests';
import { exitWithResult } from './harness';
import { readHarness } from './harness-settings';

const [, , ...testArgs] = process.argv;

await exitWithResult(() => {
  const harness = readHarness();
  return runBranchTests(harness, { folder: process.cwd(), testArgs });
});
