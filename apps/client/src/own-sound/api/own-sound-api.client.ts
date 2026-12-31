import type {
  CreateOwnSoundRequest,
  DeleteOwnSoundRequest,
  RenameOwnSoundRequest,
} from '@run-my-day/core/own-sound';

import type { ServerConnectionInterface } from '../../server-connection/server-connection.domain';
import { toRejection } from '../../server-connection/server-connection.error';
import type {
  OwnSoundApiClientInput,
  OwnSoundServerInterface,
  OwnSoundServerRejection,
  OwnSoundServerResult,
} from '../own-sound.domain';

const REJECTION_BY_CODE: Partial<Record<string, OwnSoundServerRejection>> = {
  BAD_REQUEST: 'invalid',
  NOT_FOUND: 'notFound',
  UNAUTHORIZED: 'unauthorized',
  FORBIDDEN: 'forbidden',
};

export class OwnSoundApiClient implements OwnSoundServerInterface {
  private readonly serverConnection: ServerConnectionInterface;

  constructor({ serverConnection }: OwnSoundApiClientInput) {
    this.serverConnection = serverConnection;
  }

  createOwnSound(
    request: CreateOwnSoundRequest,
    signal: AbortSignal
  ): Promise<OwnSoundServerResult> {
    const answer = this.serverConnection.rpc.ownSounds.create(request, { signal });
    return toServerResult(answer);
  }

  renameOwnSound(
    request: RenameOwnSoundRequest,
    signal: AbortSignal
  ): Promise<OwnSoundServerResult> {
    const answer = this.serverConnection.rpc.ownSounds.rename(request, { signal });
    return toServerResult(answer);
  }

  deleteOwnSound(
    request: DeleteOwnSoundRequest,
    signal: AbortSignal
  ): Promise<OwnSoundServerResult> {
    const answer = this.serverConnection.rpc.ownSounds.delete(request, { signal });
    return toServerResult(answer);
  }
}

async function toServerResult(answer: Promise<unknown>): Promise<OwnSoundServerResult> {
  try {
    await answer;
    return { type: 'saved' };
  } catch (error) {
    return toRejection(error, REJECTION_BY_CODE);
  }
}
