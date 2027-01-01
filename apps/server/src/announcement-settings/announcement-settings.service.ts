import type {
  AnnouncementSettings,
  SaveAnnouncementSettingsRequest,
} from '@run-my-day/core/announcement';

import type {
  AnnouncementSettingsRepositoryInterface,
  AnnouncementSettingsServiceInput,
  AnnouncementSettingsServiceInterface,
} from './announcement-settings.domain';

export class AnnouncementSettingsService implements AnnouncementSettingsServiceInterface {
  private readonly announcementSettingsRepository: AnnouncementSettingsRepositoryInterface;
  private readonly userId: string;

  constructor({ signedInUser, announcementSettingsRepository }: AnnouncementSettingsServiceInput) {
    this.userId = signedInUser.id;
    this.announcementSettingsRepository = announcementSettingsRepository;
  }

  findAnnouncementSettings(): Promise<AnnouncementSettings> {
    return this.announcementSettingsRepository.findAnnouncementSettings(this.userId);
  }

  saveAnnouncementSettings(request: SaveAnnouncementSettingsRequest): Promise<void> {
    return this.announcementSettingsRepository.saveAnnouncementSettings(request, this.userId);
  }
}
