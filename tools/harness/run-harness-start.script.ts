import { printResult } from './harness';
import { HARNESS } from './harness-settings';
import { startHarness } from './start-harness';

await printResult(() => startHarness(HARNESS));
