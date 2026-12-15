import { randomUUID } from 'node:crypto';

import type {
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '@run-my-day/core/task-comment';

import type {
  NewTaskComment,
  TaskCommentRepositoryInterface,
} from '../../../src/task-comment/task-comment.domain';
import { TaskCommentNotFoundError } from '../../../src/task-comment/task-comment.error';

interface StoredComment extends TaskComment {
  taskId: string;
  userId: string;
}

export class TaskCommentRepositoryFake implements TaskCommentRepositoryInterface {
  private comments: StoredComment[] = [];

  async addComment({ taskId, text, userId }: NewTaskComment): Promise<TaskComment> {
    const comment = { id: randomUUID(), createdAt: new Date().toISOString(), text, taskId, userId };
    this.comments = [comment, ...this.comments];
    return toComment(comment);
  }

  async findComments({ taskId }: TaskCommentsRequest, userId: string): Promise<TaskComment[]> {
    const owned = this.comments.filter(
      comment => comment.taskId === taskId && comment.userId === userId
    );
    return owned.map(toComment);
  }

  async lockComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment> {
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
