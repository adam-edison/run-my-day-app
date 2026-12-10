import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';

import type { RpcClient } from './api.domain';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export function createRpcClient(serverOrigin: string): RpcClient {
  const url = `${serverOrigin}/rpc`;
  const headers = { 'x-csrf-token': 'orpc' };
  const link = new RPCLink({ url, headers, fetch: fetchWithTimeout });
  return createORPCClient(link);
}

function fetchWithTimeout(request: Request, init: RequestInit): Promise<Response> {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  const signal = AbortSignal.any([request.signal, timeoutSignal]);
  return fetch(request, { ...init, signal });
}
