import type { OutboxEntry } from '@run-my-day/core/sync';
import type { Task } from '@run-my-day/core/task';

const blankSave = {
  priority: 'none' as const,
  notes: '',
  groups: [],
  steps: [],
  due: null,
  repeat: null,
  editEventId: null,
};

export function toSaveEntry(id: string, taskId: string, title: string): OutboxEntry {
  return { id, change: { type: 'updateTask', request: { ...blankSave, id: taskId, title } } };
}

export function toDeviceTask(id: string, title: string): Task {
  return {
    id,
    createdAt: '2026-12-10T10:00:00.000Z',
    lastCompletedAt: null,
    completionCount: 0,
    status: 'ready',
    priority: 'none',
    notes: '',
    due: null,
    repeat: null,
    title,
    groups: [],
    steps: [],
  };
}
