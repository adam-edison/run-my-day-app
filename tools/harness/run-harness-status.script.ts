import { listStreams, printResult } from './harness';
import { HARNESS } from './harness-settings';

await printResult(() => listStreams(HARNESS));
