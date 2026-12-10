import type { IncomingMessage } from 'node:http';

export const TRUSTED_PROXY = 'loopback';

export interface ClientAddressClientInterface {
  findClientAddress(request: IncomingMessage): string;
}
