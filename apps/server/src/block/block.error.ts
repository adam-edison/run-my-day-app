import { toNameTakenMessage } from '@run-my-day/core/block';

import { BLOCK_NAME_INDEX } from './block.domain';

export class BlockNotFoundError extends Error {
  constructor() {
    super('Block not found');
    this.name = 'BlockNotFoundError';
  }
}

export class BlockArchivedError extends Error {
  constructor() {
    super('An archived block cannot be edited until it is restored.');
    this.name = 'BlockArchivedError';
  }
}

export class BlockNameTakenError extends Error {
  constructor(takenName: string) {
    const message = toNameTakenMessage(takenName);
    super(message);
    this.name = 'BlockNameTakenError';
  }
}

export function toNameTakenError(error: unknown, name: string): unknown {
  const isNameTaken =
    error instanceof Error &&
    typeof error.cause === 'object' &&
    error.cause !== null &&
    'constraint' in error.cause &&
    error.cause.constraint === BLOCK_NAME_INDEX;

  return isNameTaken ? new BlockNameTakenError(name) : error;
}
