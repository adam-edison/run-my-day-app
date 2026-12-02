import type { IncomingMessage } from 'node:http';

import proxyAddr from 'proxy-addr';

export const TRUSTED_PROXY = 'loopback';

export function findClientAddress(request: IncomingMessage): string {
  return proxyAddr(request, TRUSTED_PROXY);
}
