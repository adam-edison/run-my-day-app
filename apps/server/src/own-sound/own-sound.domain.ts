import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  OwnSound,
  RenameOwnSoundRequest,
} from '@run-my-day/core/own-sound';
import type { StartSoundSettings } from '@run-my-day/core/task';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface OwnSoundRepositoryInterface {
  createOwnSound(request: CreateOwnSoundRequest, userId: string): Promise<void>;
  findOwnSounds(userId: string): Promise<OwnSound[]>;
  renameOwnSound(request: RenameOwnSoundRequest, userId: string): Promise<void>;
  deleteOwnSound(request: DeleteOwnSoundRequest, userId: string): Promise<void>;
}

export interface OwnSoundServiceInterface {
  createOwnSound(request: CreateOwnSoundRequest): Promise<void>;
  findOwnSounds(): Promise<OwnSound[]>;
  renameOwnSound(request: RenameOwnSoundRequest): Promise<void>;
  deleteOwnSound(request: DeleteOwnSoundRequest): Promise<void>;
  toStepsWithKnownSounds<Step extends StartSoundSettings>(steps: Step[]): Promise<Step[]>;
}

export interface OwnSoundRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface OwnSoundServiceInput {
  signedInUser: SignedInUser;
  ownSoundRepository: OwnSoundRepositoryInterface;
}

export interface OwnSoundControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
