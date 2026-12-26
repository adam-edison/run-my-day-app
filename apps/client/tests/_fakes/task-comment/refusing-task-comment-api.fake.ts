import type { AddTaskCommentRequest, EditTaskCommentRequest } from '@run-my-day/core/task-comment';
import type {
  AddCommentResult,
  EditCommentResult,
  TaskCommentRejection,
} from '@run-my-day/core/task-comment-list';

import { TaskCommentApiFake } from './task-comment-api.fake';

export class RefusingTaskCommentApiFake extends TaskCommentApiFake {
  rejection: TaskCommentRejection | undefined;

  override async addComment(request: AddTaskCommentRequest): Promise<AddCommentResult> {
    return this.rejection === undefined
      ? super.addComment(request)
      : { type: 'rejected', rejection: this.rejection };
  }

  override async editComment(request: EditTaskCommentRequest): Promise<EditCommentResult> {
    return this.rejection === undefined
      ? super.editComment(request)
      : { type: 'rejected', rejection: this.rejection };
  }
}
