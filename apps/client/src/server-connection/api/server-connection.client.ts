import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';
import { SimpleCsrfProtectionLinkPlugin } from '@orpc/client/plugins';

import type {
  RpcClient,
  ServerConnectionClientInput,
  ServerConnectionInterface,
} from '../server-connection.domain';

import { ServerRequestError } from '../server-connection.error';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export class ServerConnectionClient implements ServerConnectionInterface {
  readonly serverOrigin: string;
  readonly rpc: RpcClient;

  constructor({ serverOrigin }: ServerConnectionClientInput) {
    this.serverOrigin = serverOrigin;
    const link = new RPCLink({
      url: new URL('/rpc', serverOrigin),
      plugins: [new SimpleCsrfProtectionLinkPlugin()],
      fetch: this.fetch.bind(this),
    });
    this.rpc = createORPCClient(link);
  }

  async fetch(input: string | URL | Request, init?: RequestInit): Promise<Response> {
    const deadline = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
    const callerSignal = init?.signal ?? (input instanceof Request ? input.signal : null);
    const signal = callerSignal ? AbortSignal.any([callerSignal, deadline]) : deadline;
    try {
      return await fetch(input, { ...init, signal });
    } catch (error) {
      signal.throwIfAborted();
      throw new ServerRequestError(error);
    }
  }
}
