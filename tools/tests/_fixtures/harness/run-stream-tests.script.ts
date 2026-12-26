import { readFileSync } from 'node:fs';

import { exitWithResult } from '../../../harness/harness';
import type { Harness } from '../../../harness/harness.domain';
import { runTestFiles } from '../../../harness/test-run';

const [, , harnessPath = '', folder = '', script = '', ...files] = process.argv;
const harness = JSON.parse(readFileSync(harnessPath, 'utf8')) as Harness;

await exitWithResult(async () => {
  const { exitCode } = await runTestFiles(harness, folder, { script, files });
  return exitCode;
});
