import { parseArgs } from 'node:util';

import { publishHandTest } from './hand-tests/publish-hand-test';
import { printResult } from './harness';
import { readHarness } from './harness-settings';

const { values } = parseArgs({
  options: {
    'without-app': { type: 'boolean', default: false },
    again: { type: 'string', multiple: true, default: [] },
  },
});

await printResult(() => {
  const harness = readHarness();
  return publishHandTest(harness, process.cwd(), {
    needsApp: !values['without-app'],
    casesToRepeat: values.again.map(Number),
  });
});
