import type { AddTaskCommentRequest } from '@run-my-day/core/task-comment';
import type { AddCommentResult } from '@run-my-day/core/task-comment-list';

import { TaskCommentApiFake } from './task-comment-api.fake';

const answerMilliseconds = 600;

export class SlowTaskCommentAddApiFake extends TaskCommentApiFake {
  addCount = 0;
  isFailing = true;

  override async addComment(request: AddTaskCommentRequest): Promise<AddCommentResult> {
    this.addCount += 1;
    await new Promise(resolve => setTimeout(resolve, answerMilliseconds));

    if (this.isFailing) {
      throw new Error('The server did not answer');
    }

    return super.addComment(request);
  }
}
