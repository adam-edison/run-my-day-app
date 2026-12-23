import { readFileSync } from 'node:fs';

import { exitWithResult } from '../../../harness/harness';
import type { Harness } from '../../../harness/harness.domain';
import { runStreamTests } from '../../../harness/test-run';

const [, , harnessPath = '', folder = '', ...testArgs] = process.argv;
const harness = JSON.parse(readFileSync(harnessPath, 'utf8')) as Harness;

await exitWithResult(() => runStreamTests(harness, { folder, testArgs }));
