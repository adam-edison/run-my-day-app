import type { SaveAnnouncementSettingsRequest } from '@run-my-day/core/announcement';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  AnnouncementSettingsApiClientInput,
  AnnouncementSettingsRejection,
  AnnouncementSettingsServerInterface,
  SaveAnnouncementSettingsResult,
} from '../announcement-settings.domain';

const REJECTION_BY_CODE: Partial<Record<string, AnnouncementSettingsRejection>> = {
  BAD_REQUEST: 'invalidSettings',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class AnnouncementSettingsApiClient implements AnnouncementSettingsServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: AnnouncementSettingsApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async saveAnnouncementSettings(
    request: SaveAnnouncementSettingsRequest,
    signal: AbortSignal
  ): Promise<SaveAnnouncementSettingsResult> {
    try {
      await this.serverConnection.rpc.announcementSettings.save(request, { signal });
      return { type: 'saved' };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
