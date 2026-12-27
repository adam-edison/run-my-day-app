import { vi } from 'vitest';

import type { DeviceMoment } from '../../../src/sync/sync';
import { applyTaskSave } from '../../../src/sync/task-device-changes.helpers';
import { withPostponeChange } from '../../../src/sync/task-postpone.helpers';
import type { Task } from '../../../src/task/task';
import type { TaskEditorApiInterface } from '../../../src/task-editor/task-editor';

const defaultMoment: DeviceMoment = { history: [], now: '2026-12-16T15:00:00.000Z', routines: [] };

export function createSavingTask(task: Task, moment = defaultMoment) {
  let saved = task;

  return vi.fn<TaskEditorApiInterface['saveTask']>().mockImplementation(async request => {
    const result = applyTaskSave(saved, withPostponeChange(saved, request, moment), moment);

    if (result.type !== 'changed') {
      return result;
    }

    saved = result.task;
    return { type: 'saved', savedTask: { task: saved, editEventId: request.editEventId } };
  });
}
