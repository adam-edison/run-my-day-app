import type { AddTaskCommentRequest } from '@run-my-day/core/task-comment';
import type { AddCommentResult } from '@run-my-day/core/task-comment-list';

import { TaskCommentApiFake } from './task-comment-api.fake';

export class FailingTaskCommentAddApiFake extends TaskCommentApiFake {
  private readonly failure: Error;

  constructor(failure: Error) {
    super();
    this.failure = failure;
  }

  override async addComment(request: AddTaskCommentRequest): Promise<AddCommentResult> {
    this.addedRequests.push(request);
    throw this.failure;
  }
}
