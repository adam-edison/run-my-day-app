import type {
  Block,
  BlockChangeRequest,
  BlockRejection,
  CreateBlockRequest,
  CreateBlockResult,
  SaveBlockResult,
  UpdateBlockRequest,
} from '@run-my-day/core/block';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type { BlockApiClientInput, BlockServerInterface } from '../block.domain';

const REJECTION_BY_CODE: Partial<Record<string, BlockRejection>> = {
  BAD_REQUEST: 'invalidBlock',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
  NOT_FOUND: 'notFound',
  LOCKED: 'blockLocked',
  CONFLICT: 'nameTaken',
};

export class BlockApiClient implements BlockServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: BlockApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async createBlock(request: CreateBlockRequest, signal: AbortSignal): Promise<CreateBlockResult> {
    try {
      const block = await this.serverConnection.rpc.blocks.create(request, { signal });
      return { type: 'created', block };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }

  saveBlock(request: UpdateBlockRequest, signal: AbortSignal): Promise<SaveBlockResult> {
    const answer = this.serverConnection.rpc.blocks.update(request, { signal });
    return toSaveResult(answer);
  }

  archiveBlock(request: BlockChangeRequest, signal: AbortSignal): Promise<SaveBlockResult> {
    const answer = this.serverConnection.rpc.blocks.archive(request, { signal });
    return toSaveResult(answer);
  }

  restoreBlock(request: BlockChangeRequest, signal: AbortSignal): Promise<SaveBlockResult> {
    const answer = this.serverConnection.rpc.blocks.restore(request, { signal });
    return toSaveResult(answer);
  }
}

async function toSaveResult(answer: Promise<Block>): Promise<SaveBlockResult> {
  try {
    const block = await answer;
    return { type: 'saved', block };
  } catch (error) {
    return toRejection(error, REJECTION_BY_CODE);
  }
}
