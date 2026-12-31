import {
  type Block,
  type BlockIdRequest,
  type BlockRefusal,
  type CreateBlockRequest,
  findNameRefusals,
  type NamedBlock,
  toBlockUpdate,
  type UpdateBlockRequest,
} from '@run-my-day/core/block';

import type {
  BlockRepositoryInterface,
  BlockServiceInput,
  BlockServiceInterface,
} from './block.domain';
import { BlockArchivedError, BlockNameTakenError, BlockNotFoundError } from './block.error';

export class BlockService implements BlockServiceInterface {
  private readonly blockRepository: BlockRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, blockRepository }: BlockServiceInput) {
    this.userId = signedInUser.id;
    this.blockRepository = blockRepository;
  }

  async createBlock(request: CreateBlockRequest): Promise<Block> {
    await this.requireFreeName({ name: request.name });
    return this.blockRepository.createBlock({ ...request, userId: this.userId });
  }

  findBlocks(): Promise<Block[]> {
    return this.blockRepository.findBlocks(this.userId);
  }

  getBlock(request: BlockIdRequest): Promise<Block> {
    return this.blockRepository.getBlock(request, this.userId);
  }

  async updateBlock(request: UpdateBlockRequest): Promise<Block> {
    const blocks = await this.lockBlocks();
    const result = toBlockUpdate(request, blocks);

    if (result.type === 'refused') {
      throw toRefusalError(result.refusal);
    }

    await this.blockRepository.updateBlock(result.update, this.userId);
    return this.getBlock(request);
  }

  async archiveBlock(request: BlockIdRequest): Promise<Block> {
    await this.blockRepository.setArchived(request, true, this.userId);
    return this.getBlock(request);
  }

  async restoreBlock(request: BlockIdRequest): Promise<Block> {
    const { id, name } = await this.getBlock(request);
    await this.requireFreeName({ id, name });
    await this.blockRepository.setArchived(request, false, this.userId);
    return this.getBlock(request);
  }

  private async lockBlocks(): Promise<Block[]> {
    await this.blockRepository.lockBlocks(this.userId);
    return this.findBlocks();
  }

  private async requireFreeName(named: NamedBlock): Promise<void> {
    const blocks = await this.lockBlocks();
    const [refusal] = findNameRefusals(blocks, named);

    if (refusal !== undefined) {
      throw toRefusalError(refusal);
    }
  }
}

function toRefusalError(refusal: BlockRefusal): Error {
  if (refusal.rejection === 'nameTaken') {
    return new BlockNameTakenError(refusal.takenName);
  }

  return refusal.rejection === 'blockLocked' ? new BlockArchivedError() : new BlockNotFoundError();
}
