import { toRoutineRunState } from '../../../src/routine-run/routine-run';
import type { Task } from '../../../src/task/task';
import { toTask } from '../routine-editor/ready-routine-editor';
import type { startChangeableRun } from './changeable-run';

export function toCleanKitchen(): Task {
  const task = toTask('Clean kitchen', 600);
  const steps = ['Dishes', 'Counters', 'Floor'].flatMap(title =>
    task.steps.map(step => ({ ...step, id: title.toLowerCase(), title }))
  );
  return { ...task, steps };
}

export function toPushUpWorkout(): Task {
  const task = toTask('Push-up workout', 2);
  const down = task.steps.map(step => ({ ...step, id: 'down', title: 'Down', groupId: 'rep' }));
  const up = task.steps.map(step => ({ ...step, id: 'up', title: 'Up', groupId: 'rep' }));
  const rest = task.steps.map(step => ({ ...step, id: 'rest', title: 'Rest' }));
  return {
    ...task,
    groups: [{ id: 'rep', name: 'Rep', loopCount: 10, position: 0 }],
    steps: [...down, ...up, ...rest].map(step => ({ ...step, waitForDone: true })),
  };
}

export function readCurrentStep(actor: ReturnType<typeof startChangeableRun>['actor']) {
  const { steps, currentIndex } = toRoutineRunState(actor.getSnapshot());
  const step = steps[currentIndex];
  return [step?.stepTitle, step?.groups[0]?.roundNumber ?? null];
}
