import type { Task } from '@run-my-day/core/task';

import { toRunTask } from '../routine-run/timed-run';

const setId = '9a1b2c3d-4e5f-4a6b-8c7d-0e1f2a3b4c5d';

export function toWorkoutTask(): Task {
  const workout = toRunTask('Morning workout', [
    { title: 'Warm up', estimateSeconds: 120, waitForDone: true },
    { title: 'Squats', estimateSeconds: 90, waitForDone: true, groupId: setId },
    { title: 'Rest', estimateSeconds: 30, waitForDone: true, groupId: setId },
  ]);
  return { ...workout, groups: [{ id: setId, name: 'Set', loopCount: 3, position: 1 }] };
}
