export class CommitCheckError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CommitCheckError';
  }
}
