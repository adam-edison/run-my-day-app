import { asClass } from 'awilix';

import type { AppContainer } from '../app.container';
import { AnnouncementSettingsController } from './announcement-settings.controller';
import type {
  AnnouncementSettingsRepositoryInterface,
  AnnouncementSettingsServiceInterface,
} from './announcement-settings.domain';
import { AnnouncementSettingsRepository } from './announcement-settings.repository';
import { AnnouncementSettingsService } from './announcement-settings.service';

export interface AnnouncementSettingsServices {
  announcementSettingsController: AnnouncementSettingsController;
  announcementSettingsService: AnnouncementSettingsServiceInterface;
  announcementSettingsRepository: AnnouncementSettingsRepositoryInterface;
}

export function addAnnouncementSettingsServices(container: AppContainer): void {
  container.register({
    announcementSettingsController: asClass(AnnouncementSettingsController).singleton(),
    announcementSettingsService: asClass(AnnouncementSettingsService).scoped(),
    announcementSettingsRepository: asClass(AnnouncementSettingsRepository).scoped(),
  });
}
