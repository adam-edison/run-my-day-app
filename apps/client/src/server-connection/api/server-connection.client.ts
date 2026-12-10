import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { SimpleCsrfProtectionLinkPlugin } from '@orpc/client/plugins';

import type {
  RpcClient,
  ServerConnectionClientInput,
  ServerConnectionInterface,
} from '../server-connection.domain';

import { fetchWithDeadline } from './server-fetch.client';

export class ServerConnectionClient implements ServerConnectionInterface {
  readonly rpc: RpcClient;

  constructor({ serverOrigin }: ServerConnectionClientInput) {
    const url = new URL('/rpc', serverOrigin);
    const link = new RPCLink({
      url,
      plugins: [new SimpleCsrfProtectionLinkPlugin()],
      fetch: fetchWithDeadline,
    });
    this.rpc = createORPCClient(link);
  }
}
