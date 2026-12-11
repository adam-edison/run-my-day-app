import { randomUUID } from 'node:crypto';

import type {
  AddTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
  UpdateTaskCommentRequest,
} from '@run-my-day/core/task-comment';
import type {
  AddCommentResult,
  DeleteCommentResult,
  EditCommentResult,
  LoadCommentsResult,
  TaskCommentApiInterface,
} from '@run-my-day/core/task-comment-list';

export class TaskCommentApiFake implements TaskCommentApiInterface {
  readonly addedRequests: AddTaskCommentRequest[] = [];
  readonly editedRequests: UpdateTaskCommentRequest[] = [];
  readonly deletedRequests: TaskCommentIdRequest[] = [];
  private readonly savedComments: TaskComment[];

  constructor(comments: readonly TaskComment[] = []) {
    this.savedComments = comments.map(comment => ({ ...comment }));
  }

  get comments(): TaskComment[] {
    return this.savedComments.map(comment => ({ ...comment }));
  }

  async listComments(_request: TaskCommentsRequest): Promise<LoadCommentsResult> {
    return { type: 'loaded', comments: this.comments };
  }

  async addComment(request: AddTaskCommentRequest): Promise<AddCommentResult> {
    this.addedRequests.push(request);
    const comment = { id: randomUUID(), createdAt: '2026-12-11T12:00:00.000Z', text: request.text };
    this.savedComments.unshift(comment);
    return { type: 'added', comment: { ...comment } };
  }

  async editComment(request: UpdateTaskCommentRequest): Promise<EditCommentResult> {
    this.editedRequests.push(request);
    const comment = this.savedComments.find(saved => saved.id === request.id);

    if (comment === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    comment.text = request.text;
    return { type: 'edited', comment: { ...comment } };
  }

  async deleteComment(request: TaskCommentIdRequest): Promise<DeleteCommentResult> {
    this.deletedRequests.push(request);
    const index = this.savedComments.findIndex(saved => saved.id === request.id);

    if (index === -1) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    this.savedComments.splice(index, 1);
    return { type: 'deleted' };
  }
}
