import type { MarkStepDoneRequest, Task } from '@run-my-day/core/task';
import type {
  MarkStepDoneResult,
  TaskEditorApiInterface,
  TaskEditorRejection,
} from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class RefusingStepDoneApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private readonly rejection: TaskEditorRejection;

  constructor(task: Task, rejection: TaskEditorRejection) {
    super([task]);
    this.rejection = rejection;
  }

  override async markStepDone(request: MarkStepDoneRequest): Promise<MarkStepDoneResult> {
    this.stepDoneRequests.push(request);
    return { type: 'rejected', rejection: this.rejection };
  }
}
