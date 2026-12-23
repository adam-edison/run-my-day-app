import type { RunLogApiInterface, RunStoreInterface } from '@run-my-day/core/routine-run';

import { RunLogApiFake } from './run-log-api.fake';
import { RunStoreFake } from './run-store.fake';

interface RunClientFakes {
  runLogApi?: RunLogApiInterface;
  runStore?: RunStoreInterface;
}

export function createRunClientsFake({
  runLogApi = new RunLogApiFake(),
  runStore = new RunStoreFake(),
}: RunClientFakes) {
  return { runLogApi, runStore };
}
