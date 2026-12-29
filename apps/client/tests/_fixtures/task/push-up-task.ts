import type { Task } from '@run-my-day/core/task';

import { toTabataTask } from './tabata-task';

const setId = '1b2c3d4e-5f6a-4b7c-8d9e-0f1a2b3c4d5e';
const repId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';

export function toPushUpTask(isNested: boolean): Task {
  const tabata = toTabataTask(true);
  const [down, up, rest] = tabata.steps;
  return {
    ...tabata,
    title: 'Push-up workout',
    groups: [
      { id: setId, name: 'Set', loopCount: 3, position: isNested ? 0 : 2 },
      {
        id: repId,
        name: 'Rep',
        loopCount: 10,
        position: 0,
        ...(isNested ? { parentGroupId: setId } : {}),
      },
    ],
    steps: [
      { ...down!, title: 'Down', estimateSeconds: 2 },
      { ...up!, title: 'Up', estimateSeconds: 2 },
      { ...rest!, title: 'Rest', estimateSeconds: 60, groupId: setId },
    ],
  };
}
