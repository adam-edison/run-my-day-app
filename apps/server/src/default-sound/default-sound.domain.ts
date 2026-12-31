import type { DefaultSoundSettings, SaveDefaultSoundRequest } from '@run-my-day/core/announcement';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface DefaultSoundRepositoryInterface {
  findDefaultSound(userId: string): Promise<DefaultSoundSettings>;
  saveDefaultSound(request: SaveDefaultSoundRequest, userId: string): Promise<void>;
}

export interface DefaultSoundServiceInterface {
  findDefaultSound(): Promise<DefaultSoundSettings>;
  saveDefaultSound(request: SaveDefaultSoundRequest): Promise<void>;
}

export interface DefaultSoundRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface DefaultSoundServiceInput {
  signedInUser: SignedInUser;
  defaultSoundRepository: DefaultSoundRepositoryInterface;
}

export interface DefaultSoundControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
