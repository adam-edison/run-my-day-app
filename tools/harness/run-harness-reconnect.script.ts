import { printResult } from './harness';
import { readHarness } from './harness-settings';
import { reconnectStreams } from './reconnect-streams';

await printResult(() => {
  const harness = readHarness();
  return reconnectStreams(harness);
});
