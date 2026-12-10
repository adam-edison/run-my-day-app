import { createORPCClient } from '@orpc/client';
import { RPCLink } from '@orpc/client/fetch';

import type { RpcClient } from './api.domain';

const REQUEST_TIMEOUT_MILLISECONDS = 10_000;

export function createRpcClient(serverOrigin: string): RpcClient {
  const url = `${serverOrigin}/rpc`;
  const headers = { 'x-csrf-token': 'orpc' };
  const link = new RPCLink({ url, headers });
  return createORPCClient(link);
}

export function withRequestTimeout(signal: AbortSignal): AbortSignal {
  const timeoutSignal = AbortSignal.timeout(REQUEST_TIMEOUT_MILLISECONDS);
  return AbortSignal.any([signal, timeoutSignal]);
}
