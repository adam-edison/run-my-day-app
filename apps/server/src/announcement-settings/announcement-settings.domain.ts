import type {
  AnnouncementSettings,
  SaveAnnouncementSettingsRequest,
} from '@run-my-day/core/announcement';

import type { api } from '../api/api.domain';
import type { SignedInUser } from '../authentication/authentication.domain';
import type { DatabaseTransaction } from '../database/database.domain';

export interface AnnouncementSettingsRepositoryInterface {
  findAnnouncementSettings(userId: string): Promise<AnnouncementSettings>;
  saveAnnouncementSettings(request: SaveAnnouncementSettingsRequest, userId: string): Promise<void>;
}

export interface AnnouncementSettingsServiceInterface {
  findAnnouncementSettings(): Promise<AnnouncementSettings>;
  saveAnnouncementSettings(request: SaveAnnouncementSettingsRequest): Promise<void>;
}

export interface AnnouncementSettingsRepositoryInput {
  databaseTransaction: DatabaseTransaction;
}

export interface AnnouncementSettingsServiceInput {
  signedInUser: SignedInUser;
  announcementSettingsRepository: AnnouncementSettingsRepositoryInterface;
}

export interface AnnouncementSettingsControllerInput {
  userTransactionMiddleware: { signedInApi: ReturnType<typeof api.use> };
}
