import type { TaskViewCondition, TaskViewGroup } from '../../../src/task-view/task-view.domain';

export function toAllFilter(...conditions: Omit<TaskViewCondition, 'type'>[]): TaskViewGroup {
  return {
    type: 'group',
    match: 'all',
    conditions: conditions.map(condition => ({ type: 'condition' as const, ...condition })),
  };
}
