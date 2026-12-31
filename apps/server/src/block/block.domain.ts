import type {
  Block,
  BlockIdRequest,
  BlockUpdate,
  CreateBlockRequest,
  UpdateBlockRequest,
} from '@run-my-day/core/block';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export const BLOCK_NAME_INDEX = 'block_user_id_name_index';

export interface NewBlock extends CreateBlockRequest {
  userId: string;
}

export interface BlockRepositoryInterface {
  createBlock(block: NewBlock): Promise<Block>;
  findBlocks(userId: string): Promise<Block[]>;
  getBlock(request: BlockIdRequest, userId: string): Promise<Block>;
  lockBlocks(userId: string): Promise<void>;
  updateBlock(update: BlockUpdate, userId: string): Promise<void>;
  setArchived(request: BlockIdRequest, isArchived: boolean, userId: string): Promise<void>;
}

export interface BlockServiceInterface {
  createBlock(request: CreateBlockRequest): Promise<Block>;
  findBlocks(): Promise<Block[]>;
  getBlock(request: BlockIdRequest): Promise<Block>;
  updateBlock(request: UpdateBlockRequest): Promise<Block>;
  archiveBlock(request: BlockIdRequest): Promise<Block>;
  restoreBlock(request: BlockIdRequest): Promise<Block>;
}

export interface BlockRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface BlockServiceInput {
  signedInUser: SignedInUser;
  blockRepository: BlockRepositoryInterface;
}

export interface BlockControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
