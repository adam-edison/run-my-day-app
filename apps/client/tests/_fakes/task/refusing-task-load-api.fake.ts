import type {
  LoadTaskResult,
  TaskEditorApiInterface,
  TaskEditorRejection,
} from '@run-my-day/core/task-editor';

import { TaskApiFake } from './task-api.fake';

export class RefusingTaskLoadApiFake extends TaskApiFake implements TaskEditorApiInterface {
  private readonly rejection: TaskEditorRejection;

  constructor(rejection: TaskEditorRejection) {
    super();
    this.rejection = rejection;
  }

  override async getTask(): Promise<LoadTaskResult> {
    return { type: 'rejected', rejection: this.rejection };
  }
}
