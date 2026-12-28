export class LabelNotFoundError extends Error {
  constructor() {
    super('Category or tag not found');
    this.name = 'LabelNotFoundError';
  }
}

export class LabelMoveRefusedError extends Error {
  constructor() {
    super('This tag cannot move there.');
    this.name = 'LabelMoveRefusedError';
  }
}
