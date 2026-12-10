import type { IncomingMessage } from 'node:http';

import proxyAddr from 'proxy-addr';

import { type ClientAddressClientInterface, TRUSTED_PROXY } from './client-address.domain';

export class ClientAddressClient implements ClientAddressClientInterface {
  findClientAddress(request: IncomingMessage): string {
    return proxyAddr(request, TRUSTED_PROXY);
  }
}
