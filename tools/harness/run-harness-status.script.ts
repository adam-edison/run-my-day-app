import { listStreams } from './harness';
import { HARNESS, printResult } from './harness-settings';

await printResult(() => listStreams(HARNESS));
