import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';

import type {
  RpcClient,
  ServerConnectionClientInput,
  ServerConnectionInterface,
} from './api.domain';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export class ServerConnectionClient implements ServerConnectionInterface {
  readonly rpc: RpcClient;

  constructor({ serverOrigin }: ServerConnectionClientInput) {
    const url = `${serverOrigin}/rpc`;
    const headers = { 'x-csrf-token': 'orpc' };
    const link = new RPCLink({ url, headers, fetch: this.fetchWithTimeout });
    this.rpc = createORPCClient(link);
  }

  private fetchWithTimeout(request: Request, init: RequestInit): Promise<Response> {
    const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
    const signal = AbortSignal.any([request.signal, timeoutSignal]);
    return fetch(request, { ...init, signal });
  }
}
