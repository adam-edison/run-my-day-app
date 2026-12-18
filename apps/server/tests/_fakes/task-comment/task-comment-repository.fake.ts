import { randomUUID } from 'node:crypto';

import type {
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '@run-my-day/core/task-comment';

import type {
  NewTaskComment,
  TaskCommentCreation,
  TaskCommentRepositoryInterface,
} from '../../../src/task-comment/task-comment.domain';
import { TaskCommentNotFoundError } from '../../../src/task-comment/task-comment.error';

interface StoredComment extends TaskComment {
  taskId: string;
  userId: string;
  operationId: string;
}

export class TaskCommentRepositoryFake implements TaskCommentRepositoryInterface {
  private comments: StoredComment[] = [];

  async addComment({
    userId,
    operationId,
    ...fields
  }: NewTaskComment): Promise<TaskCommentCreation> {
    const first = this.comments.find(
      saved => saved.userId === userId && saved.operationId === operationId
    );

    if (first !== undefined && first.taskId !== fields.taskId) {
      throw new TaskCommentNotFoundError();
    }

    if (first !== undefined) {
      return { comment: toComment(first), isNew: false };
    }

    const createdAt = new Date().toISOString();
    const comment = { ...fields, id: randomUUID(), createdAt, userId, operationId };
    this.comments = [comment, ...this.comments];
    return { comment: toComment(comment), isNew: true };
  }

  async findComments({ taskId }: TaskCommentsRequest, userId: string): Promise<TaskComment[]> {
    const owned = this.comments.filter(
      comment => comment.taskId === taskId && comment.userId === userId
    );
    return owned.map(toComment);
  }

  async findComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment> {
    const comment = this.requireComment(request, userId);
    return toComment(comment);
  }

  async editComment(
    { text, ...request }: EditTaskCommentRequest,
    userId: string
  ): Promise<TaskComment> {
    const comment = this.requireComment(request, userId);
    comment.text = text;
    return toComment(comment);
  }

  async deleteComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment> {
    const comment = this.requireComment(request, userId);
    this.comments = this.comments.filter(saved => saved !== comment);
    return toComment(comment);
  }

  private requireComment({ taskId, id }: TaskCommentIdRequest, userId: string): StoredComment {
    const comment = this.comments.find(
      saved => saved.id === id && saved.taskId === taskId && saved.userId === userId
    );

    if (comment === undefined) {
      throw new TaskCommentNotFoundError();
    }

    return comment;
  }
}

function toComment({ id, createdAt, text }: StoredComment): TaskComment {
  return { id, createdAt, text };
}
