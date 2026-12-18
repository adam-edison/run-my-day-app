export class TaskCommentNotFoundError extends Error {
  constructor() {
    super('Comment not found');
    this.name = 'TaskCommentNotFoundError';
  }
}
