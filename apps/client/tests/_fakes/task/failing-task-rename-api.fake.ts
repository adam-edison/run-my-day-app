import type { Task, UpdateTaskRequest } from '@run-my-day/core/task';
import type {
  RenameTaskResult,
  TaskEditorApiInterface,
  TaskEditorRejection,
} from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class FailingTaskRenameApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private readonly failure: TaskEditorRejection | Error;

  constructor(task: Task, failure: TaskEditorRejection | Error) {
    super([task]);
    this.failure = failure;
  }

  override async renameTask(request: UpdateTaskRequest): Promise<RenameTaskResult> {
    this.renamedTasks.push(request);
    if (this.failure instanceof Error) {
      throw this.failure;
    }

    return { type: 'rejected', rejection: this.failure };
  }
}
