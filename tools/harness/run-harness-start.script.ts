import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { startHarness } from './start-harness';

const [, , numbersText] = process.argv;

await printResult(() => {
  const harness = readHarness();
  return startHarness(harness, numbersText);
});
