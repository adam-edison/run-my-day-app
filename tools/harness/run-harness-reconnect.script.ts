import { printResult } from './harness';
import { HARNESS } from './harness-settings';
import { reconnectStreams } from './reconnect-streams';

await printResult(() => reconnectStreams(HARNESS));
