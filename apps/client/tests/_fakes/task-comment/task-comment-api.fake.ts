import type {
  AddTaskCommentRequest,
  EditTaskCommentRequest,
  TaskComment,
  TaskCommentIdRequest,
} from '@run-my-day/core/task-comment';
import type {
  AddCommentResult,
  DeleteCommentResult,
  EditCommentResult,
  LoadCommentsResult,
  TaskCommentApiInterface,
} from '@run-my-day/core/task-comment-list';

export class TaskCommentApiFake implements TaskCommentApiInterface {
  private comments: TaskComment[];
  private readonly commentIdsByOperation = new Map<string, string>();
  private nextNumber = 1;

  constructor(comments: TaskComment[] = []) {
    this.comments = comments;
  }

  async listComments(): Promise<LoadCommentsResult> {
    return { type: 'loaded', comments: structuredClone(this.comments) };
  }

  async addComment({ text, operationId }: AddTaskCommentRequest): Promise<AddCommentResult> {
    const firstId = this.commentIdsByOperation.get(operationId);
    const first = this.comments.find(saved => saved.id === firstId);

    if (first !== undefined) {
      return { type: 'added', comment: structuredClone(first) };
    }

    const id = `00000000-0000-4000-8000-${String(this.nextNumber).padStart(12, '0')}`;
    this.nextNumber += 1;
    const comment = { id, createdAt: '2026-12-18T06:00:00.000Z', text };
    this.comments = [comment, ...this.comments];
    this.commentIdsByOperation.set(operationId, id);
    return { type: 'added', comment: structuredClone(comment) };
  }

  async editComment({ id, text }: EditTaskCommentRequest): Promise<EditCommentResult> {
    const comment = this.comments.find(saved => saved.id === id);

    if (comment === undefined) {
      return { type: 'rejected', rejection: 'notFound' };
    }

    comment.text = text;
    return { type: 'edited', comment: structuredClone(comment) };
  }

  async deleteComment({ id }: TaskCommentIdRequest): Promise<DeleteCommentResult> {
    this.comments = this.comments.filter(saved => saved.id !== id);
    return { type: 'deleted' };
  }
}
