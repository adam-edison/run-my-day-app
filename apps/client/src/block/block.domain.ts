import type { BlockApiInterface } from '@run-my-day/core/block';

import type { ServerConnectionInterface } from '../server-connection/server-connection.domain';

export interface BlockApiClientInput {
  serverConnection: ServerConnectionInterface;
}

export type BlockServerInterface = Omit<BlockApiInterface, 'listBlocks' | 'getBlock'>;
