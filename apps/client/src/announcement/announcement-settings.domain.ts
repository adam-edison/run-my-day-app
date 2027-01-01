import type {
  AnnouncementSettings,
  SaveAnnouncementSettingsRequest,
} from '@run-my-day/core/announcement';

import type { DeviceLoaderInterface } from '../device-data/device-data.domain';
import type { IdClientInterface } from '../id/id.domain';
import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface AnnouncementSettingsApiInterface {
  readSettings(): Promise<AnnouncementSettings>;
  saveSettings(settings: AnnouncementSettings): Promise<void>;
}

export interface AnnouncementSettingsApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type AnnouncementSettingsRejection = 'invalidSettings' | 'unauthorized' | 'forbidden';

export type SaveAnnouncementSettingsResult =
  { type: 'saved' } | { type: 'rejected'; rejection: AnnouncementSettingsRejection };

export interface AnnouncementSettingsServerInterface {
  saveAnnouncementSettings(
    request: SaveAnnouncementSettingsRequest,
    signal: AbortSignal
  ): Promise<SaveAnnouncementSettingsResult>;
}

export interface DeviceAnnouncementSettingsClientInput {
  deviceLoader: DeviceLoaderInterface;
  ids: IdClientInterface;
}
