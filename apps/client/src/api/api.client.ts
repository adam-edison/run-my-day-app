import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import type { ContractRouterClient } from '@orpc/contract';
import type { contract } from '@run-my-day/core/contract';

import { readServerOrigin } from './server-origin.client';

const RPC_PATH = '/rpc';

const link = new RPCLink({
  url: () => `${readServerOrigin()}${RPC_PATH}`,
  headers: { 'x-csrf-token': 'orpc' },
});

export const apiClient: ContractRouterClient<typeof contract> = createORPCClient(link);
