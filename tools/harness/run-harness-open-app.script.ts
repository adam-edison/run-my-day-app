import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { openStreamApp } from './open-app';

const [, , streamText] = process.argv;

await printResult(() => {
  const harness = readHarness();
  return openStreamApp(harness, streamText);
});
