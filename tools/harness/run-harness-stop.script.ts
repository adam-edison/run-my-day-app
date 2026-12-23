import { printResult } from './harness';
import { HARNESS } from './harness-settings';
import { stopHarness } from './stop-harness';

await printResult(() => stopHarness(HARNESS));
