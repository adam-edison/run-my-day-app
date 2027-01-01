import { parseArgs } from 'node:util';

import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { prepareHandTest } from './prepare-hand-test';

const { values } = parseArgs({
  options: { 'merge-main': { type: 'boolean', default: false } },
});

await printResult(() => {
  const harness = readHarness();
  return prepareHandTest(harness, process.cwd(), { mergesMain: values['merge-main'] });
});
