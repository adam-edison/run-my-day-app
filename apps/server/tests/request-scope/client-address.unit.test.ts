import type { IncomingHttpHeaders, IncomingMessage } from 'node:http';

import { describe, expect, it } from 'vitest';

import { findClientAddress } from '../../src/request-scope/client-address';

function createRequest(remoteAddress: string, headers: IncomingHttpHeaders): IncomingMessage {
  const request = { socket: { remoteAddress }, headers };
  return request as unknown as IncomingMessage;
}

describe('findClientAddress', () => {
  describe('with a loopback socket address', () => {
    it('reads the X-Forwarded-For client address', () => {
      const request = createRequest('127.0.0.1', { 'x-forwarded-for': '100.64.0.5' });
      const clientAddress = findClientAddress(request);
      expect(clientAddress).toBe('100.64.0.5');
    });
  });

  describe('with a socket address outside loopback', () => {
    it('reads the socket address', () => {
      const request = createRequest('192.168.1.20', { 'x-forwarded-for': '100.64.0.5' });
      const clientAddress = findClientAddress(request);
      expect(clientAddress).toBe('192.168.1.20');
    });
  });

  describe('without an X-Forwarded-For header', () => {
    it('reads the socket address', () => {
      const request = createRequest('127.0.0.1', {});
      const clientAddress = findClientAddress(request);
      expect(clientAddress).toBe('127.0.0.1');
    });
  });
});
