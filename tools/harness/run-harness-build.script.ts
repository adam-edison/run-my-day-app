import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { startBuild } from './start-build';

const [, , ticketNumber] = process.argv;

await printResult(() => {
  const harness = readHarness();
  return startBuild(harness, ticketNumber);
});
