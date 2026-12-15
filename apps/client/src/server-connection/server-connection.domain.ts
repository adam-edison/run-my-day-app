import type { ContractRouterClient } from '@orpc/contract';
import type { contract } from '@run-my-day/core/contract';

import type { ContractVersionCheckInterface } from '../app-update/app-update.domain';

export type RpcClient = ContractRouterClient<typeof contract>;

export interface ServerConnectionInterface {
  readonly serverOrigin: string;
  readonly rpc: RpcClient;
  fetch(input: string | URL | Request, init?: RequestInit): Promise<Response>;
  onUnauthorized(listener: () => void): () => void;
}

export interface ServerConnectionClientInput {
  serverOrigin: string;
  requestTimeoutMilliseconds: number;
  contractVersionCheck: ContractVersionCheckInterface;
}

export const SERVER_UNREACHABLE_MESSAGE = 'The server cannot be reached';
