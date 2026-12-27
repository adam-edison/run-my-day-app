import type { DeviceMoment } from '../../../src/sync/sync';
import {
  applyCompletionUndo,
  applyNextDate,
  applyTaskSave,
} from '../../../src/sync/task-device-changes.helpers';
import { toNextDateRequest, withPostponeChange } from '../../../src/sync/task-postpone.helpers';
import type { Task } from '../../../src/task/task';
import type { TaskMenuApiInterface } from '../../../src/task-menu/task-menu';

const notFound = { type: 'rejected', rejection: 'notFound' } as const;

export class KeptTasksFake implements TaskMenuApiInterface {
  readonly tasks: Map<string, Task>;
  private readonly moment: DeviceMoment;

  constructor(tasks: Task[], moment: DeviceMoment) {
    this.tasks = new Map(tasks.map(task => [task.id, task]));
    this.moment = moment;
  }

  readTask(id: string): Task {
    const task = this.tasks.get(id);

    if (task === undefined) {
      throw new Error(`No task has the ID ${id}`);
    }

    return task;
  }

  getTask: TaskMenuApiInterface['getTask'] = async ({ id }) => {
    const task = this.tasks.get(id);
    return task === undefined ? notFound : { type: 'loaded', task };
  };

  saveTask: TaskMenuApiInterface['saveTask'] = async request => {
    const before = this.readTask(request.id);
    const counted = withPostponeChange(before, request, this.moment);
    const result = applyTaskSave(before, counted, this.moment);

    if (result.type !== 'changed') {
      return result;
    }

    this.tasks.set(request.id, result.task);
    return { type: 'saved', savedTask: { task: result.task, editEventId: null } };
  };

  moveToNextDate: TaskMenuApiInterface['moveToNextDate'] = async ({ id }) => {
    const before = this.readTask(id);
    const next = toNextDateRequest(before, this.moment);
    const result = next.type === 'none' ? notFound : applyNextDate(before, next.request);

    if (result.type !== 'changed') {
      return result;
    }

    this.tasks.set(id, result.task);
    return { type: 'moved', task: result.task };
  };

  undoCompletion: TaskMenuApiInterface['undoCompletion'] = async ({ id, completion }) => {
    const result = applyCompletionUndo(this.readTask(id), completion);

    if (result.type !== 'changed') {
      return result;
    }

    this.tasks.set(id, result.task);
    return { type: 'restored', task: result.task };
  };
}
