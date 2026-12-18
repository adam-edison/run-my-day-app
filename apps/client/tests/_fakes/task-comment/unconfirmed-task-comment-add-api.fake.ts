import type { AddTaskCommentRequest } from '@run-my-day/core/task-comment';
import type { AddCommentResult } from '@run-my-day/core/task-comment-list';

import { TaskCommentApiFake } from './task-comment-api.fake';

export class UnconfirmedTaskCommentAddApiFake extends TaskCommentApiFake {
  private isAnswerLost = true;

  override async addComment(request: AddTaskCommentRequest): Promise<AddCommentResult> {
    const result = await super.addComment(request);

    if (this.isAnswerLost) {
      this.isAnswerLost = false;
      throw new Error('The server did not answer');
    }

    return result;
  }
}
