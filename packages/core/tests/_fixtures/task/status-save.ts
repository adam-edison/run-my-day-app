import { toTaskUpdate } from '../../../src/task/task-update.helpers';
import type { Task } from '../../../src/task/task';

export function saveStatus(before: Task, status: 'ready' | 'archived'): Task {
  const { id, title, groups, due, repeat } = before;
  const steps = before.steps.map(step => ({
    id: step.id,
    title: step.title,
    estimateSeconds: step.estimateSeconds,
    groupId: step.groupId,
  }));
  const labels = { categoryId: null, tagIds: [] };
  const request = { id, title, status, ...labels, groups, steps, due, repeat, editEventId: null };
  const moment = { previousRepeat: repeat, history: [], now: '2026-12-17T09:00:00.000Z' };
  const result = toTaskUpdate(before, request, moment);

  if (result.type === 'refused') {
    throw new Error(`Expected a saved task instead of ${result.refusal}`);
  }

  return {
    ...before,
    ...result.update,
    groups: before.groups,
    steps: toSavedSteps(before, result),
  };
}

function toSavedSteps(
  before: Task,
  { update }: Extract<ReturnType<typeof toTaskUpdate>, { type: 'update' }>
): Task['steps'] {
  return before.steps.map((step, index) => ({ ...step, ...update.steps[index], id: step.id }));
}
