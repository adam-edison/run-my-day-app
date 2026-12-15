import type { AddCommentResult } from '@run-my-day/core/task-comment-list';

import { TaskCommentApiFake } from './task-comment-api.fake';

export class FailingTaskCommentAddApiFake extends TaskCommentApiFake {
  override async addComment(): Promise<AddCommentResult> {
    throw new Error('The server did not answer');
  }
}
