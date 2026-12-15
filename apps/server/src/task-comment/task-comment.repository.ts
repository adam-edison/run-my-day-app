import type {
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
  TaskCommentsRequest,
} from '@run-my-day/core/task-comment';
import { and, desc, eq } from 'drizzle-orm';

import type { DatabaseTransaction } from '../database/database.domain';
import type {
  NewTaskComment,
  TaskCommentRepositoryInput,
  TaskCommentRepositoryInterface,
} from './task-comment.domain';
import { TaskCommentNotFoundError } from './task-comment.error';
import { taskComment } from './task-comment.schema';

const commentColumns = {
  id: taskComment.id,
  createdAt: taskComment.createdAt,
  text: taskComment.text,
};

type TaskCommentRow = Pick<typeof taskComment.$inferSelect, keyof typeof commentColumns>;

export class TaskCommentRepository implements TaskCommentRepositoryInterface {
  private readonly transaction: DatabaseTransaction;

  constructor({ databaseTransaction }: TaskCommentRepositoryInput) {
    this.transaction = databaseTransaction;
  }

  async addComment({ taskId, text, userId }: NewTaskComment): Promise<TaskComment> {
    const [row] = await this.transaction
      .insert(taskComment)
      .values({ taskId, text, userId })
      .returning(commentColumns);

    if (row === undefined) {
      throw new Error('PostgreSQL returned no comment after inserting it');
    }

    return toComment(row);
  }

  async findComments({ taskId }: TaskCommentsRequest, userId: string): Promise<TaskComment[]> {
    const belongsToTask = eq(taskComment.taskId, taskId);
    const ownedByUser = eq(taskComment.userId, userId);
    const ownedTaskComments = and(belongsToTask, ownedByUser);
    const newestFirst = [desc(taskComment.createdAt), desc(taskComment.sequence)];
    const rows = await this.transaction
      .select(commentColumns)
      .from(taskComment)
      .where(ownedTaskComments)
      .orderBy(...newestFirst);
    return rows.map(toComment);
  }

  async lockComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment> {
    const matchesComment = ownedComment(request, userId);
    const [row] = await this.transaction
      .select(commentColumns)
      .from(taskComment)
      .where(matchesComment)
      .for('update');

    if (row === undefined) {
      throw new TaskCommentNotFoundError();
    }

    return toComment(row);
  }

  async editComment(
    { text, ...request }: EditTaskCommentRequest,
    userId: string
  ): Promise<TaskComment> {
    const matchesComment = ownedComment(request, userId);
    const [row] = await this.transaction
      .update(taskComment)
      .set({ text })
      .where(matchesComment)
      .returning(commentColumns);

    if (row === undefined) {
      throw new TaskCommentNotFoundError();
    }

    return toComment(row);
  }

  async deleteComment(request: TaskCommentIdRequest, userId: string): Promise<TaskComment> {
    const matchesComment = ownedComment(request, userId);
    const [row] = await this.transaction
      .delete(taskComment)
      .where(matchesComment)
      .returning(commentColumns);

    if (row === undefined) {
      throw new TaskCommentNotFoundError();
    }

    return toComment(row);
  }
}

function toComment({ id, createdAt, text }: TaskCommentRow): TaskComment {
  return { id, createdAt: createdAt.toISOString(), text };
}

function ownedComment({ taskId, id }: TaskCommentIdRequest, userId: string) {
  const matchesId = eq(taskComment.id, id);
  const belongsToTask = eq(taskComment.taskId, taskId);
  const ownedByUser = eq(taskComment.userId, userId);
  return and(matchesId, belongsToTask, ownedByUser);
}
