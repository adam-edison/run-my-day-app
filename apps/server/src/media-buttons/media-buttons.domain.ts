import type { MediaButtons, SaveMediaButtonRequest } from '@run-my-day/core/media-buttons';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface MediaButtonsRepositoryInterface {
  findMediaButtons(userId: string): Promise<MediaButtons>;
  saveMediaButton(userId: string, request: SaveMediaButtonRequest): Promise<void>;
}

export interface MediaButtonsServiceInterface {
  findMediaButtons(): Promise<MediaButtons>;
  saveMediaButton(request: SaveMediaButtonRequest): Promise<MediaButtons>;
}

export interface MediaButtonsRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface MediaButtonsServiceInput {
  signedInUser: SignedInUser;
  mediaButtonsRepository: MediaButtonsRepositoryInterface;
}

export interface MediaButtonsControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
