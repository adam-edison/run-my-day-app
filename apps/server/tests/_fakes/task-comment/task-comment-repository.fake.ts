import { randomUUID } from 'node:crypto';

import type {
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
  UpdateTaskCommentRequest,
} from '@run-my-day/core/task-comment';

import type {
  NewTaskComment,
  TaskCommentRepositoryInterface,
} from '../../../src/task-comment/task-comment.domain';
import { TaskCommentNotFoundError } from '../../../src/task-comment/task-comment.error';

interface SavedComment extends TaskComment {
  taskId: string;
  userId: string;
}

export class TaskCommentRepositoryFake implements TaskCommentRepositoryInterface {
  private comments: SavedComment[] = [];

  async addComment({ taskId, text, userId }: NewTaskComment): Promise<TaskComment> {
    const createdAt = new Date().toISOString();
    const comment = { id: randomUUID(), createdAt, text, taskId, userId };
    this.comments = [comment, ...this.comments];
    return toComment(comment);
  }

  async findComments({ taskId }: TaskCommentsRequest, userId: string): Promise<TaskComment[]> {
    const matching = this.comments.filter(
      comment => comment.taskId === taskId && comment.userId === userId
    );
    return matching.map(toComment);
  }

  async getComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment> {
    const comment = this.requireComment(request, userId);
    return toComment(comment);
  }

  async updateComment(
    { text, ...request }: UpdateTaskCommentRequest,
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

  private requireComment({ taskId, id }: TaskCommentIdRequest, userId: string): SavedComment {
    const comment = this.comments.find(
      saved => saved.id === id && saved.taskId === taskId && saved.userId === userId
    );

    if (comment === undefined) {
      throw new TaskCommentNotFoundError();
    }

    return comment;
  }
}

function toComment({ id, createdAt, text }: SavedComment): TaskComment {
  return { id, createdAt, text };
}
