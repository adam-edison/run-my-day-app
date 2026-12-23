import { freeStreamByNumber, printResult } from './harness';
import { readHarness } from './harness-settings';

const [, , streamText] = process.argv;

await printResult(() => {
  const harness = readHarness();
  return freeStreamByNumber(harness, streamText);
});
