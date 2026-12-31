import type { SaveDefaultSoundRequest } from '@run-my-day/core/announcement';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  DefaultSoundApiClientInput,
  DefaultSoundRejection,
  DefaultSoundServerInterface,
  SaveDefaultSoundResult,
} from '../default-sound.domain';

const REJECTION_BY_CODE: Partial<Record<string, DefaultSoundRejection>> = {
  BAD_REQUEST: 'invalidSound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class DefaultSoundApiClient implements DefaultSoundServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: DefaultSoundApiClientInput) {
    this.serverConnection = serverConnection;
  }

  async saveDefaultSound(
    request: SaveDefaultSoundRequest,
    signal: AbortSignal
  ): Promise<SaveDefaultSoundResult> {
    try {
      await this.serverConnection.rpc.defaultSound.save(request, { signal });
      return { type: 'saved' };
    } catch (error) {
      return toRejection(error, REJECTION_BY_CODE);
    }
  }
}
