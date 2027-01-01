import type { StartSound, StepChanges, Task } from '../../../src/task/task';
import { toTwoDeviceStep, toTwoDeviceTask } from '../sync/two-device-task';

export const plankId = '7f1c2d3e-4b5a-4c6d-8e9f-0a1b2c3d4e01';

type StartSoundChanges = StepChanges['steps']['changed'][number]['startSoundChanges'];

export function toPlankTask(startSounds?: StartSound[]): Task {
  const plank = { ...toTwoDeviceStep(plankId, 'Plank'), startSounds };
  return toTwoDeviceTask('Workout', [plank]);
}

export function toPlankChanges(startSoundChanges: StartSoundChanges): StepChanges {
  return {
    groups: { added: [], changed: [], deletedIds: [] },
    steps: { added: [], changed: [{ id: plankId, startSoundChanges }], deletedIds: [] },
  };
}
