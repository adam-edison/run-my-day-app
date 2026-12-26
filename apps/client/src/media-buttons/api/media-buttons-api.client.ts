import type { MediaButtons, SaveMediaButtonRequest } from '@run-my-day/core/media-buttons';

import type { MediaButtonsServerInterface } from '../../device-data/device-data.domain';
import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import type { MediaButtonsApiClientInput } from '../media-buttons.domain';

export class MediaButtonsApiClient implements MediaButtonsServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: MediaButtonsApiClientInput) {
    this.serverConnection = serverConnection;
  }

  saveMediaButton(request: SaveMediaButtonRequest, signal: AbortSignal): Promise<MediaButtons> {
    return this.serverConnection.rpc.mediaButtons.save(request, { signal });
  }
}
