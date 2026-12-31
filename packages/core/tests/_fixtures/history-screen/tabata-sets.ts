import type { Task } from '../../../src/task/task';
import { toTaskOf } from '../routine-run/run-by-hand';

export function toTabataSets(): Task {
  const set = { id: 'set', name: 'Set', loopCount: 3, position: 0 };
  const round = { id: 'round', name: 'Round', loopCount: 2, position: 0, parentGroupId: 'set' };
  const steps = [
    { title: 'Work', estimateSeconds: 5, groupId: 'round' },
    { title: 'Rest', estimateSeconds: 5, groupId: 'round' },
    { title: 'Set break', estimateSeconds: 1, groupId: 'set' },
  ];
  return toTaskOf('Tabata', steps, { groups: [set, round] });
}
